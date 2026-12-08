import "server-only";
import { ASSISTANT_MODELS } from "@/lib/assistant-models";
import {
  ASSISTANT_SUGGESTIONS,
  type AssistantPublicConfig,
  type AssistantSuggestion,
} from "@/lib/assistant-public";
import { env } from "@/lib/env";

/**
 * Assembles the public half of the assistant's configuration on the server.
 *
 * It reads `env` and nothing else - no headers, no cookies, no session - so a
 * cached page can call it without narrowing its own cache scope. The shapes
 * and the chip copy live in `@/lib/assistant-public`, which the client half
 * imports; this file only decides whether the feature is on and which model
 * starts selected.
 */

export type { AssistantPublicConfig, AssistantSuggestion };

export function getAssistantPublicConfig(): AssistantPublicConfig {
  return {
    enabled: env.hasAssistant,
    models: ASSISTANT_MODELS,
    defaultModelId: env.assistantDefaultModel,
    suggestions: ASSISTANT_SUGGESTIONS,
  };
}
