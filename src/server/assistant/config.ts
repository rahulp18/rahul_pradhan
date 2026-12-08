import "server-only";
import { env } from "@/lib/env";

/**
 * Every ceiling the assistant answers under, in one place.
 *
 * These are not style preferences. The endpoint is public, unauthenticated and
 * costs money (or free-tier quota) per call, so each limit is load-bearing.
 */

/*
 * The three conversation ceilings are defined in `@/lib/assistant-limits` and
 * re-exported here, because the composer has to count against exactly the
 * numbers this route rejects on. Everything below is server-only.
 */
export { MAX_MESSAGES, MAX_MESSAGE_CHARS, MAX_TOTAL_CHARS } from "@/lib/assistant-limits";

/** Ceiling on the portfolio digest in the system prompt (~3k tokens). */
export const MAX_CONTEXT_CHARS = 12_000;

/** Per response. Well under every allowlisted model's own ceiling. */
export const MAX_OUTPUT_TOKENS = 1_200;

/**
 * Model call -> tool call -> model call -> tool call is already generous for
 * "show me the projects". Without a stop condition a loop costs real money.
 */
export const MAX_TOOL_STEPS = 4;

/** Rate-limit rows older than this are swept; the longest window is a day. */
export const RATE_LIMIT_RETENTION_MS = 48 * 60 * 60 * 1_000;

/** Odds that a given request also runs the sweep. Cheap amortised cleanup, no cron. */
export const RATE_LIMIT_SWEEP_CHANCE = 0.02;

export const rateLimits = {
  perMinute: env.ASSISTANT_RATE_PER_MINUTE,
  perDay: env.ASSISTANT_RATE_PER_DAY,
  globalPerDay: env.ASSISTANT_GLOBAL_DAILY_CAP,
} as const;
