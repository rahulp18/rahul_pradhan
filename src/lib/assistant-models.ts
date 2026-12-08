import { z } from "zod";

/**
 * Models the visitor may pick in the AI assistant, as an allowlist.
 *
 * Every id here is a **zero-cost OpenRouter endpoint** (`:free`), verified on
 * 2026-12-08 against https://openrouter.ai/api/v1/models for `tools` support,
 * which the assistant's tool calling needs. Owner's decision: free only.
 *
 * No `server-only` here on purpose: the model picker is a client component and
 * needs the labels. Everything in this file is public information.
 *
 * SECURITY: the chat route must accept a model id only if it is in this list.
 * Without that check a visitor could name any OpenRouter model - including the
 * paid ones - and bill it to the owner's account.
 *
 * What "free" costs instead, and what the route must handle:
 *  - Free endpoints run on shared capacity, so OpenRouter itself answers 429 or
 *    503 when they are busy. That is NOT the site's own rate limit and must be
 *    reported differently: "the free model is busy, try another" rather than
 *    "you have asked too much".
 *  - OpenRouter caps free-model requests per account per day. The owner's
 *    ASSISTANT_GLOBAL_DAILY_CAP should sit below that cap, not above it.
 *  - Free endpoints generally require prompt logging to be enabled on the
 *    OpenRouter account's privacy settings. Visitor questions therefore leave
 *    the site; the chat UI must say so in one line near the input.
 */

export type AssistantModel = {
  /** OpenRouter model id, e.g. "google/gemma-4-31b-it:free". */
  id: string;
  /** Short name shown in the picker. */
  label: string;
  /** Vendor, for grouping and the logo slot. */
  vendor: "Google" | "NVIDIA";
  /** One line the visitor reads before choosing. */
  blurb: string;
  /** Badge in the picker. */
  tier: "fast" | "balanced" | "deep";
  /** Context window in tokens. */
  contextWindow: number;
  /** Provider's ceiling for one response; `maxOutputTokens` must stay under it. */
  maxOutputTokens: number;
};

export const ASSISTANT_MODELS = [
  {
    id: "google/gemma-4-26b-a4b-it:free",
    label: "Gemma 4 26B",
    vendor: "Google",
    blurb: "Near-31B quality at a fraction of the compute. The default.",
    tier: "fast",
    contextWindow: 262_144,
    maxOutputTokens: 32_768,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    label: "Nemotron 3.5 Lightning",
    vendor: "NVIDIA",
    blurb: "Built for high-throughput agent work. Quickest to first token.",
    tier: "fast",
    contextWindow: 1_000_000,
    maxOutputTokens: 65_536,
  },
  {
    id: "google/gemma-4-31b-it:free",
    label: "Gemma 4 31B",
    vendor: "Google",
    blurb: "Dense model with native function calling and a thinking mode.",
    tier: "balanced",
    contextWindow: 262_144,
    maxOutputTokens: 32_768,
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    label: "Nemotron 3.5 Super",
    vendor: "NVIDIA",
    blurb: "120B mixture-of-experts. Reads images and documents too.",
    tier: "balanced",
    contextWindow: 1_000_000,
    maxOutputTokens: 131_072,
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    label: "Nemotron 3 Ultra",
    vendor: "NVIDIA",
    blurb: "The strongest reasoning here. Slower, and busiest at peak times.",
    tier: "deep",
    contextWindow: 1_000_000,
    maxOutputTokens: 65_536,
  },
] as const satisfies readonly AssistantModel[];

export type AssistantModelId = (typeof ASSISTANT_MODELS)[number]["id"];

export const ASSISTANT_MODEL_IDS = ASSISTANT_MODELS.map((m) => m.id) as readonly AssistantModelId[];

/** Used when the request names no model, and when `ASSISTANT_DEFAULT_MODEL` is unset. */
export const DEFAULT_ASSISTANT_MODEL: AssistantModelId = "google/gemma-4-26b-a4b-it:free";

export function isAssistantModelId(value: unknown): value is AssistantModelId {
  return typeof value === "string" && (ASSISTANT_MODEL_IDS as readonly string[]).includes(value);
}

export function getAssistantModel(id: AssistantModelId): AssistantModel {
  const found = ASSISTANT_MODELS.find((m) => m.id === id);
  // Unreachable while `id` is an AssistantModelId; kept so a bad cast fails loudly.
  if (!found) throw new Error(`Unknown assistant model: ${id}`);
  return found;
}

/**
 * Request-body validator. Rejects anything outside the allowlist.
 *
 * No `.default()` here on purpose: the fallback belongs to the server, which
 * resolves an absent id against `ASSISTANT_DEFAULT_MODEL` before dropping back
 * to `DEFAULT_ASSISTANT_MODEL`. A default baked in here would silently win over
 * the owner's own setting.
 */
export const assistantModelIdSchema = z.enum(
  ASSISTANT_MODEL_IDS as unknown as [AssistantModelId, ...AssistantModelId[]],
);
