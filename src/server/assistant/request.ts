import "server-only";
import type { ModelMessage } from "ai";
import { z } from "zod";
import { assistantModelIdSchema } from "@/lib/assistant-models";
import { MAX_MESSAGES, MAX_MESSAGE_CHARS, MAX_TOTAL_CHARS } from "./config";

/**
 * The wire format for POST /api/chat.
 *
 * Deliberately narrower than the AI SDK's own `UIMessage`: a turn is a role and
 * a string, nothing else. The history on this endpoint is supplied by the
 * caller and the caller is anonymous, so anything the schema accepts is
 * something a visitor can forge. Accepting whole UI messages would mean
 * accepting client-authored *tool results* and *system* turns - a free hand to
 * tell the model it already looked something up, or to rewrite its
 * instructions. A role and a string cannot carry either.
 *
 * The cost is that previous tool output is not replayed to the model on later
 * turns. That is acceptable here: tool results are derived from the portfolio
 * and any of them can be fetched again in one call.
 *
 * The client therefore maps `useChat`'s messages to this shape with
 * `prepareSendMessagesRequest`.
 */

const turnSchema = z.strictObject({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
});

export const chatRequestSchema = z.strictObject({
  // Optional, but still allowlisted when present: omitting it means "use the
  // site's default", while naming a model outside the list is a 400.
  modelId: assistantModelIdSchema.optional(),
  messages: z
    .array(turnSchema)
    .min(1)
    .max(MAX_MESSAGES)
    .refine((turns) => turns[turns.length - 1]?.role === "user", {
      message: "The last message must come from the visitor.",
    })
    .refine((turns) => turns.reduce((n, t) => n + t.text.length, 0) <= MAX_TOTAL_CHARS, {
      message: `The conversation must be under ${MAX_TOTAL_CHARS} characters in total.`,
    }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** The validated turns as model messages. No system turn: the route owns that. */
export function toModelMessages(turns: ChatRequest["messages"]): ModelMessage[] {
  return turns.map((t) =>
    t.role === "user"
      ? ({ role: "user", content: t.text } satisfies ModelMessage)
      : ({ role: "assistant", content: t.text } satisfies ModelMessage),
  );
}

/** Flattens zod issues into one short sentence for the 400 body. */
export function describeIssues(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "The request body was not valid.";
  const path = first.path.filter((p) => typeof p === "string").join(".");
  return path ? `${path}: ${first.message}` : first.message;
}
