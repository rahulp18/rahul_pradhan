import "server-only";

/**
 * Strips `providerMetadata` out of a UI message stream before it leaves the
 * server.
 *
 * `sendReasoning: false` suppresses the dedicated reasoning parts, but it does
 * not touch provider metadata, and OpenRouter attaches the model's full
 * chain-of-thought to tool parts as `openrouter.reasoning_details`. The
 * reasoning models in the allowlist think out loud about their instructions,
 * so that field was observed paraphrasing the system prompt on an ordinary
 * question - to any visitor willing to read the raw SSE stream.
 *
 * Filtering it in the UI would not help: the endpoint is public and the stream
 * can be read with `curl`. This is the last point that can withhold it.
 *
 * Nothing the client needs lives in that field, so it is dropped whole rather
 * than picked over - a denylist of known-chatty keys would have to be updated
 * every time a provider adds one.
 */

const DATA_PREFIX = "data: ";

export function redactProviderMetadata(response: Response): Response {
  const body = response.body;
  if (!body) return response;

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  // SSE events can be split across chunk boundaries, so whatever follows the
  // last newline is held back until the next chunk completes it.
  let pending = "";

  const transform = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      pending += decoder.decode(chunk, { stream: true });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${redactLine(line)}\n`));
      }
    },
    flush(controller) {
      pending += decoder.decode();
      if (pending) controller.enqueue(encoder.encode(redactLine(pending)));
    },
  });

  return new Response(body.pipeThrough(transform), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

function redactLine(line: string): string {
  if (!line.startsWith(DATA_PREFIX)) return line;
  const payload = line.slice(DATA_PREFIX.length);
  if (!payload || payload === "[DONE]") return line;
  try {
    const parsed: unknown = JSON.parse(payload);
    if (!isRecord(parsed) || !("providerMetadata" in parsed)) return line;
    delete parsed.providerMetadata;
    return DATA_PREFIX + JSON.stringify(parsed);
  } catch {
    // Not a JSON event this function understands. Passing it through unchanged
    // is the safe default: a malformed rewrite would break the stream.
    return line;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
