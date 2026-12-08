import type { UIDataTypes, UIMessage } from "ai";
import {
  MAX_MESSAGES,
  MAX_MESSAGE_CHARS,
  MAX_TOTAL_CHARS,
} from "@/lib/assistant-limits";
import type {
  AssistantContactCard,
  AssistantEducationList,
  AssistantExperienceList,
  AssistantNotFound,
  AssistantProjectDetail,
  AssistantProjectList,
  AssistantSearchResults,
  AssistantSkillList,
} from "@/lib/assistant-results";

/**
 * The client's view of the assistant's tools.
 *
 * Written out by hand rather than derived with `InferUITools`, because the
 * tool definitions live in `src/server/assistant/tools.ts`, which imports
 * `server-only` and the database. Pulling that into a client component to
 * recover a type would ship the whole server half of the assistant to the
 * browser - or, more likely, fail the build. The shapes themselves already
 * live in `@/lib/assistant-results`, which exists for exactly this crossing;
 * only the input/output pairing is restated here.
 *
 * Keep the keys in step with `assistantTools`. If one drifts, the renderer for
 * it stops being reachable and the switch in `results/tool-result.tsx` falls
 * through to its generic branch rather than breaking.
 */
export type AssistantUITools = {
  showProjects: {
    input: { search?: string; featuredOnly?: boolean; limit?: number };
    output: AssistantProjectList;
  };
  showProject: {
    input: { slug: string };
    output: AssistantProjectDetail | AssistantNotFound;
  };
  showSkills: { input: { category?: string }; output: AssistantSkillList };
  showExperience: { input: Record<string, never>; output: AssistantExperienceList };
  showEducation: { input: Record<string, never>; output: AssistantEducationList };
  showContact: {
    input: Record<string, never>;
    output: AssistantContactCard | AssistantNotFound;
  };
  searchPortfolio: { input: { query: string }; output: AssistantSearchResults };
};

export type AssistantUIMessage = UIMessage<unknown, UIDataTypes, AssistantUITools>;

/** What the route accepts: a role and a string, nothing else. */
export type WireTurn = { role: "user" | "assistant"; text: string };

/** The visible prose of a message, with the tool parts left out. */
export function messageText(message: AssistantUIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("")
    .trim();
}

/**
 * Flattens the UI history into the narrow wire format the route validates.
 *
 * Three rules, and all three mirror a check in `chatRequestSchema`, so the
 * visitor never watches a request travel to the server only to come back a
 * 400: at most `MAX_MESSAGES` turns, at most `MAX_TOTAL_CHARS` across them,
 * and the last turn must be the visitor's.
 *
 * Tool results are deliberately dropped. They are not part of the wire format
 * - the route refuses client-authored tool output, because an anonymous caller
 * could otherwise tell the model it had already looked something up - and the
 * model can fetch any of them again in a single call.
 */
export function toWireMessages(messages: AssistantUIMessage[]): WireTurn[] {
  const turns: WireTurn[] = [];
  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") continue;
    const text = messageText(message).slice(0, MAX_MESSAGE_CHARS);
    // An assistant turn that is nothing but tool cards has no text to send.
    if (!text) continue;
    turns.push({ role: message.role, text });
  }

  let kept = turns.slice(-MAX_MESSAGES);
  const total = (list: WireTurn[]) => list.reduce((n, t) => n + t.text.length, 0);
  while (kept.length > 1 && total(kept) > MAX_TOTAL_CHARS) kept = kept.slice(1);
  while (kept.length > 0 && kept[kept.length - 1]?.role !== "user") {
    kept = kept.slice(0, -1);
  }
  return kept;
}
