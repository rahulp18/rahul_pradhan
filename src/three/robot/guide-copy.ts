/** Guide copy (pure). Wording lives in code; making it admin-editable would need a schema change (follow-up). */

export type QuestionKind = "welcome" | "home-again" | "after-station";

/** First word of the full name ("Rahul Pradhan" -> "Rahul"), tolerant of extra spaces. */
export function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

export function questionFor(kind: QuestionKind, firstName: string): string {
  switch (kind) {
    case "welcome":
      return firstName
        ? `Hi, I'm ${firstName}'s guide! What would you like to see?`
        : "Hi, I'm your guide! What would you like to see?";
    case "home-again":
      return "Where to next?";
    case "after-station":
      return "What would you like to see next?";
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}
