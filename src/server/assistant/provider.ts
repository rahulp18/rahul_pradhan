import "server-only";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { env } from "@/lib/env";
import { getSiteUrl } from "@/lib/site";

/**
 * The only place in the codebase that holds the OpenRouter key.
 *
 * `HTTP-Referer` and `X-Title` are OpenRouter's app-attribution headers. The
 * referer is the site's own public origin and the title is deliberately
 * generic: nothing identifying the owner or a visitor is sent.
 */

let instance: ReturnType<typeof createOpenRouter> | null = null;

export class AssistantDisabledError extends Error {
  constructor() {
    super("The AI assistant is not configured.");
    this.name = "AssistantDisabledError";
  }
}

export function getOpenRouter(): ReturnType<typeof createOpenRouter> {
  if (!env.hasAssistant || !env.OPENROUTER_API_KEY) throw new AssistantDisabledError();
  instance ??= createOpenRouter({
    apiKey: env.OPENROUTER_API_KEY,
    headers: {
      "HTTP-Referer": getSiteUrl(),
      "X-Title": "Portfolio Assistant",
    },
  });
  return instance;
}
