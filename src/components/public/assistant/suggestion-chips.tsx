"use client";

import type { MouseEvent } from "react";
import type { AssistantSuggestion } from "@/lib/assistant-public";

/**
 * The opening moves.
 *
 * Each one is a real anchor into the written portfolio, and the click handler
 * only takes it over when the chat can actually act: with JavaScript off, or
 * before hydration, these are six links to six sections and the page still
 * works. A modified click (new tab, middle button) is left alone for the same
 * reason.
 *
 * Clicking fills the input and focuses it; it does not send. The owner asked
 * for that explicitly: a suggestion is a starting point someone edits, and
 * sending on click spends one of their rate-limited questions on wording they
 * did not choose.
 */

type Props = {
  suggestions: readonly AssistantSuggestion[];
  onPick: (question: string) => void;
};

function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function SuggestionChips({ suggestions, onPick }: Props) {
  if (suggestions.length === 0) return null;
  return (
    <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Suggested questions">
      {suggestions.map((suggestion) => (
        <li key={suggestion.id}>
          <a
            href={suggestion.href}
            onClick={(event) => {
              if (!isPlainClick(event)) return;
              event.preventDefault();
              onPick(suggestion.question);
            }}
            className="action"
          >
            {suggestion.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
