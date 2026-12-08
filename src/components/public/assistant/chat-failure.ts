import { APICallError } from "ai";

/**
 * Every way a question can fail, as something the UI can act on.
 *
 * Failures reach the client by two different roads and they do not look alike.
 * A refusal - 429, 503, a bad request - is an HTTP response, so the transport
 * raises an `APICallError` carrying the route's JSON body. A failure *after*
 * the stream has opened - a busy free endpoint, a rejected API key - cannot
 * change the status code any more, so the route writes it into the stream as
 * an error part and all the client receives is a string. That string is tagged
 * `[code]` at source precisely so this file does not have to pattern-match
 * prose that someone will reword one day.
 *
 * The distinction matters to the visitor, not just to the logs: "the model is
 * busy" means pick another model and ask again, "you have asked too much"
 * means wait, and the two must never be shown with the same wording.
 */

export type ChatFailure =
  | {
      kind: "rate-limited";
      message: string;
      /** When the exhausted window rolls over, from the route's body. */
      resetAt: Date | null;
      /** "minute" | "day" | "global" - which ceiling was hit. */
      scope: string | null;
    }
  | { kind: "model-busy"; message: string }
  | { kind: "disabled"; message: string }
  | { kind: "misconfigured"; message: string }
  | { kind: "offline"; message: string }
  | { kind: "aborted"; message: string }
  | { kind: "generic"; message: string };

type ProblemBody = {
  error?: unknown;
  message?: unknown;
  scope?: unknown;
  resetAt?: unknown;
};

function parseBody(raw: string | undefined): ProblemBody | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? (parsed as ProblemBody) : null;
  } catch {
    return null;
  }
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function date(value: unknown): Date | null {
  const text = str(value);
  if (!text) return null;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Strips the `[code]` tag the route prefixes onto in-stream failures. */
const TAGGED = /^\[([a-z_]+)\]\s*/;

const GENERIC = "Something went wrong. Try asking again in a moment.";

export function parseChatFailure(error: unknown): ChatFailure {
  // A dropped connection reads exactly like a server failure from here, and
  // telling someone the site is broken when their wifi is off is worse than
  // saying nothing. Checked first, because it explains every other symptom.
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      kind: "offline",
      message: "You appear to be offline. Reconnect and ask again - your question is still here.",
    };
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return { kind: "aborted", message: "Stopped." };
  }

  if (APICallError.isInstance(error)) {
    const body = parseBody(error.responseBody ?? undefined);
    const message = str(body?.message) ?? GENERIC;
    const code = str(body?.error);

    if (error.statusCode === 429 || code === "rate_limited") {
      return {
        kind: "rate-limited",
        message,
        resetAt: date(body?.resetAt),
        scope: str(body?.scope),
      };
    }
    if (error.statusCode === 503 || code === "assistant_disabled") {
      return { kind: "disabled", message };
    }
    if (error.statusCode === 401 || error.statusCode === 403) {
      return { kind: "misconfigured", message };
    }
    // 400s are the client's own fault - a history that outgrew its caps, or a
    // model id the allowlist refused - and there is nothing a visitor can do
    // about either, so they read as the generic failure with the real reason.
    return { kind: "generic", message };
  }

  const raw = error instanceof Error ? error.message : String(error ?? "");
  const match = TAGGED.exec(raw);
  const message = match ? raw.slice(match[0].length) : raw;
  const code = match?.[1];

  if (code === "model_busy") return { kind: "model-busy", message };
  if (code === "misconfigured") return { kind: "misconfigured", message };
  if (code === "provider_error") return { kind: "generic", message };

  return { kind: "generic", message: message.trim() || GENERIC };
}

/** "in 42s" / "in 3 min" / "tomorrow", for the countdown on a 429 card. */
export function describeReset(resetAt: Date | null, now: number): string | null {
  if (!resetAt) return null;
  const seconds = Math.ceil((resetAt.getTime() - now) / 1000);
  if (seconds <= 0) return "now";
  if (seconds < 60) return `in ${seconds}s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours >= 20 ? "tomorrow" : `in about ${hours} h`;
}
