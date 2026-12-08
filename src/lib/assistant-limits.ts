/**
 * The conversation ceilings, shared by both sides of the chat endpoint.
 *
 * The server enforces these - a client cap is a courtesy, not a control, and
 * anyone can post whatever they like to `/api/chat`. They live here rather
 * than in `src/server/assistant/config.ts` only so the composer can count
 * characters against the *same* numbers the route will reject on, instead of
 * letting a visitor type a 3,000-character question and discover at send time
 * that it was never going to be accepted.
 *
 * No `server-only` and no imports: this file crosses into client components.
 */

/** Turns of history the client may send. Older turns are the client's to drop. */
export const MAX_MESSAGES = 16;

/** Per message. Long enough for a real question, short enough to bound a prompt. */
export const MAX_MESSAGE_CHARS = 2_000;

/** Across the whole conversation, so 16 maximum-length messages still cannot land. */
export const MAX_TOTAL_CHARS = 12_000;
