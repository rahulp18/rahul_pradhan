import type { AssistantModel, AssistantModelId } from "@/lib/assistant-models";

/**
 * Everything the chat UI is allowed to know.
 *
 * This is the seam between the secret half of the assistant and the public
 * half. The UI is a client component, so whatever the server hands it ends up
 * in the HTML payload: it may contain nothing but information the site already
 * publishes. The OpenRouter key is read only in `server/assistant/provider.ts`
 * and never travels through here.
 *
 * The types and the chip copy live in `src/lib` rather than beside the server
 * function that assembles them, because a client component has to name them -
 * and `src/server/assistant/public-config.ts` imports `server-only`, so even a
 * type-only import from there would read as a boundary violation to anyone
 * grepping for one.
 */

/** One suggestion chip. Clicking it fills the input; it does not send. */
export type AssistantSuggestion = {
  /** Stable key, also the section it belongs to. */
  id: string;
  /** Chip text. Short enough to sit on one line on a phone. */
  label: string;
  /** Written into the input when the chip is clicked. */
  question: string;
  /**
   * Where the chip points when JavaScript is off. The chips are real anchors
   * into the written portfolio at `/classic`, so the site keeps working
   * without the assistant - the click handler only intercepts them when the
   * chat is live.
   */
  href: string;
};

export type AssistantPublicConfig = {
  /** False when the site has no OpenRouter key: the UI must render nothing. */
  enabled: boolean;
  /** The pickable models, in the order the picker shows them. */
  models: readonly AssistantModel[];
  /** Pre-selected unless the visitor has a stored choice. */
  defaultModelId: AssistantModelId;
  suggestions: readonly AssistantSuggestion[];
};

/**
 * The questions are deliberately phrased the way a recruiter would ask them,
 * and without pronouns for the owner - the assistant answers in the third
 * person and the chips should not put words in its mouth.
 */
export const ASSISTANT_SUGGESTIONS: readonly AssistantSuggestion[] = [
  {
    id: "about",
    label: "Who is this?",
    question: "Give me a short summary of who this is and what they do.",
    href: "/classic#about",
  },
  {
    id: "projects",
    label: "Best projects",
    question: "Which projects here are the most impressive, and why?",
    href: "/classic#projects",
  },
  {
    id: "experience",
    label: "Work history",
    question: "Walk me through the work history, most recent first.",
    href: "/classic#experience",
  },
  {
    id: "skills",
    label: "Strongest skills",
    question: "Which technologies are the strongest here?",
    href: "/classic#skills",
  },
  {
    id: "education",
    label: "Qualifications",
    question: "What qualifications and certifications are listed?",
    href: "/classic#education",
  },
  {
    id: "contact",
    label: "Get in touch",
    question: "How do I get in touch about a role?",
    href: "/classic#contact",
  },
] as const;
