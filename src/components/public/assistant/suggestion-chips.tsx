"use client";

import type { CSSProperties, MouseEvent } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import type { AssistantSuggestion } from "@/lib/assistant-public";
import { CornerTicks } from "@/components/public/sections/section-shell";

/**
 * The opening moves.
 *
 * Each chip is a real anchor into the written portfolio, and the click handler
 * only takes it over when the chat can actually act: with JavaScript off, or
 * before hydration, these are six links to six sections and the page still
 * works. A modified click (new tab, middle button) is left alone for the same
 * reason - a visitor who means to open the section in a tab should get the
 * section, not a question typed into a box they cannot see.
 *
 * Clicking fills the input and focuses it; it does not send. The owner asked
 * for that explicitly, and it is the right call: a chip is a starting point
 * someone edits, and sending on click spends one of their rate-limited
 * questions on wording they did not choose.
 *
 * The stagger is `data-enter`, not the `.stagger`/`.reveal` pair the written
 * portfolio uses: these mount and unmount as the thread empties and fills, and
 * a scroll reveal only ever runs for elements that existed when the motion
 * runtime started.
 */

type Props = {
  suggestions: readonly AssistantSuggestion[];
  onPick: (question: string) => void;
};

function isPlainClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function SuggestionChips({ suggestions, onPick }: Props) {
  if (suggestions.length === 0) return null;

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {suggestions.map((suggestion, index) => (
        <li
          key={suggestion.id}
          data-enter
          style={{ "--enter-i": index + 4 } as CSSProperties}
        >
          <a
            href={suggestion.href}
            onClick={(event) => {
              if (!isPlainClick(event)) return;
              event.preventDefault();
              onPick(suggestion.question);
            }}
            className="panel lift sheen group relative flex w-full items-center gap-3 overflow-hidden p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <CornerTicks className="[--tick-inset:0.4375rem] [--tick-len:7px]" />
            <span aria-hidden className="index-tag shrink-0">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.8125rem] font-medium tracking-tight">
                {suggestion.label}
              </span>
              <span className="mt-0.5 block truncate text-[0.6875rem] text-muted-foreground">
                {suggestion.question}
              </span>
            </span>
            <ArrowUpRightIcon
              aria-hidden
              className="size-3.5 shrink-0 text-muted-foreground/50 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-phase-accent"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
