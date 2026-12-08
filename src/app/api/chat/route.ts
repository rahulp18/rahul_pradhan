import { APICallError, RetryError, stepCountIs, streamText } from "ai";
import { getAssistantModel } from "@/lib/assistant-models";
import { env } from "@/lib/env";
import { getSiteUrl } from "@/lib/site";
import { MAX_OUTPUT_TOKENS, MAX_TOOL_STEPS } from "@/server/assistant/config";
import { getAssistantContext } from "@/server/assistant/context";
import { buildSystemPrompt } from "@/server/assistant/prompt";
import { getOpenRouter } from "@/server/assistant/provider";
import { redactProviderMetadata } from "@/server/assistant/redact-stream";
import {
  chatRequestSchema,
  describeIssues,
  toModelMessages,
} from "@/server/assistant/request";
import {
  checkRateLimit,
  getClientIp,
  refundRateLimit,
  sweepRateLimits,
  type RateLimitReceipt,
  type RateLimitVerdict,
} from "@/server/assistant/rate-limit";
import { assistantTools } from "@/server/assistant/tools";

/**
 * The public chat endpoint.
 *
 * No `export const runtime`: Cache Components requires the Node.js runtime,
 * which is the default, and rejects the export even when it says "nodejs".
 *
 * This handler does not call `requireAdmin()`, and that is deliberate. It is a
 * public, read-only endpoint - every tool reads data the site already
 * publishes, and none of them writes. What has to be defended is cost and
 * abuse, which is what the rate limiter, the model allowlist and the request
 * caps are for.
 *
 * Nothing here is cached. A cached response would be served without running the
 * handler at all, so the rate limit would not apply to it.
 */

/** Streaming can outlast the default budget on a busy free model. */
export const maxDuration = 60;

const JSON_HEADERS = { "content-type": "application/json", "cache-control": "no-store" };

function problem(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
  headers: Record<string, string> = {},
) {
  return new Response(JSON.stringify({ error: code, message, ...extra }), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

/** Rejects cross-site POSTs. Same-origin only; a missing Origin is a non-browser caller. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(getSiteUrl()).origin;
  } catch {
    return false;
  }
}

function rateLimitHeaders(verdict: RateLimitVerdict): Record<string, string> {
  const resetSeconds = Math.max(1, Math.ceil((verdict.resetAt.getTime() - Date.now()) / 1000));
  return {
    "RateLimit-Limit": String(verdict.limit),
    "RateLimit-Remaining": String(verdict.ok ? verdict.remaining : 0),
    "RateLimit-Reset": String(resetSeconds),
    ...(verdict.ok ? {} : { "Retry-After": String(resetSeconds) }),
  };
}

const LIMIT_MESSAGES: Record<string, string> = {
  minute: "That is a lot of questions at once. Give it a minute and ask again.",
  day: "You have reached today's question limit. The whole portfolio is still on the page below.",
  global: "The assistant has hit its daily limit for everyone. Please try again tomorrow.",
};

/**
 * Digs the real provider failure out of whatever the SDK wrapped it in.
 *
 * This matters more than it looks. When a free endpoint answers 429 the SDK
 * retries, and what finally surfaces is a `RetryError` holding the original
 * `APICallError` - so a naive `APICallError.isInstance` check sees nothing,
 * reports "something went wrong", and bills the visitor for a request the
 * house failed to make. The `cause` walk covers wrappers added elsewhere; the
 * depth bound keeps a self-referential cause from looping.
 */
function unwrapProviderError(error: unknown): unknown {
  let current = error;
  for (let depth = 0; depth < 5; depth += 1) {
    if (APICallError.isInstance(current)) return current;
    if (RetryError.isInstance(current) && current.lastError) {
      current = current.lastError;
      continue;
    }
    const cause: unknown = (current as { cause?: unknown } | null)?.cause;
    if (!cause) break;
    current = cause;
  }
  return current;
}

/** True for failures the house caused, where the visitor's allowance is refunded. */
function isUpstreamCapacityError(error: unknown): boolean {
  const inner = unwrapProviderError(error);
  return APICallError.isInstance(inner) && (inner.statusCode === 429 || inner.statusCode === 503);
}

/**
 * Turns a provider failure into one sentence a visitor can act on.
 *
 * A busy free endpoint is the common case and reads nothing like a bug, so it
 * gets its own wording: the fix is to pick another model, not to wait.
 *
 * Each message carries a leading `[code]` tag. The UI needs to tell these
 * three apart - a busy model opens the model picker, a misconfigured key does
 * not - and it receives them as an error *part in the stream*, where there is
 * no status code to read. Matching on the prose would break the moment the
 * wording were edited. The tag is stripped before the sentence is shown, and a
 * client reading the stream directly still gets a usable line.
 */
function describeProviderError(error: unknown): string {
  const inner = unwrapProviderError(error);
  if (APICallError.isInstance(inner)) {
    if (inner.statusCode === 429 || inner.statusCode === 503) {
      console.warn("[assistant] upstream capacity error", inner.statusCode);
      return "[model_busy] That model is busy right now. Pick another model and ask again - this one is free, so it shares capacity with everyone.";
    }
    if (inner.statusCode === 401 || inner.statusCode === 403) {
      console.error("[assistant] OpenRouter rejected the API key", inner.statusCode);
      return "[misconfigured] The assistant is not configured correctly. The site owner has been left a note in the server logs.";
    }
  }
  console.error("[assistant] provider error", error);
  return "[provider_error] Something went wrong reaching the model. Try again in a moment.";
}

export async function POST(request: Request): Promise<Response> {
  if (!env.hasAssistant) {
    return problem(
      503,
      "assistant_disabled",
      "The assistant is not configured on this site.",
    );
  }

  if (!isSameOrigin(request)) {
    return problem(403, "forbidden_origin", "This endpoint only answers its own site.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problem(400, "invalid_json", "The request body must be JSON.");
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return problem(400, "invalid_request", describeIssues(parsed.error));
  }

  // No address means no way to limit the caller, and an unlimited public LLM
  // endpoint is worse than an unavailable one.
  const ip = getClientIp(request.headers);
  if (!ip) {
    return problem(
      400,
      "unidentified_client",
      "The request arrived without a client address, so it cannot be rate limited.",
    );
  }

  const { verdict, receipt } = await checkRateLimit(ip);
  if (!verdict.ok) {
    return problem(
      429,
      "rate_limited",
      LIMIT_MESSAGES[verdict.scope] ?? "Too many requests.",
      { scope: verdict.scope, resetAt: verdict.resetAt.toISOString() },
      // The refusal is exactly where a client most needs to be told how long to
      // wait, so the RateLimit-* headers and Retry-After belong here, not only
      // on the responses that succeeded.
      rateLimitHeaders(verdict),
    );
  }

  void sweepRateLimits().catch((error: unknown) => {
    console.error("[assistant] rate-limit sweep failed", error);
  });

  const context = await getAssistantContext();
  // An absent id falls back to the owner's ASSISTANT_DEFAULT_MODEL, which the
  // env schema has already checked against the same allowlist.
  const model = getAssistantModel(parsed.data.modelId ?? env.assistantDefaultModel);

  const result = streamText({
    model: getOpenRouter()(model.id),
    system: buildSystemPrompt(context),
    messages: toModelMessages(parsed.data.messages),
    tools: assistantTools,
    stopWhen: stepCountIs(MAX_TOOL_STEPS),
    maxOutputTokens: Math.min(MAX_OUTPUT_TOKENS, model.maxOutputTokens),
    temperature: 0.3,
    // The SDK's default of two retries is wrong for free endpoints: when one is
    // rate-limited upstream, every retry is another request off the account's
    // daily free quota and another few seconds the visitor waits for the same
    // answer. Fail fast and let them pick a different model.
    maxRetries: 1,
    abortSignal: request.signal,
  });

  // `onError` can fire more than once on a stream the SDK retries, and a
  // second refund would hand back an allowance the visitor never spent.
  const refund = refundOnce(receipt);

  return redactProviderMetadata(
    result.toUIMessageStreamResponse({
      headers: { ...rateLimitHeaders(verdict), "cache-control": "no-store" },
      // The SDK sends reasoning to the client by default, and the reasoning
      // models in the allowlist think out loud *about their instructions* -
      // observed quoting the system prompt back almost verbatim while
      // correctly refusing to reveal it. Suppressing it in the UI would not be
      // enough, because the SSE stream is readable directly with curl. The
      // only place that can withhold it is here.
      sendReasoning: false,
      // Likewise: source parts would expose fetch URLs the model was given.
      sendSources: false,
      onError: (error) => {
        if (isUpstreamCapacityError(error)) refund();
        return describeProviderError(error);
      },
    }),
  );
}

function refundOnce(receipt: RateLimitReceipt): () => void {
  let spent = false;
  return () => {
    if (spent) return;
    spent = true;
    void refundRateLimit(receipt).catch((error: unknown) => {
      console.error("[assistant] rate-limit refund failed", error);
    });
  };
}

/** Anything but POST. Keeps a stray GET from looking like a broken endpoint. */
export function GET(): Response {
  return problem(405, "method_not_allowed", "Send a POST request to talk to the assistant.");
}
