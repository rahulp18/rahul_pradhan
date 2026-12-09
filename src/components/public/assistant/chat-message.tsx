"use client";

import { useState } from "react";
import { isToolUIPart } from "ai";
import { CheckIcon, CopyIcon, RotateCcwIcon, SparklesIcon } from "lucide-react";
import { Markdown } from "@/components/public/markdown";
import { ToolResult, type AssistantToolPart } from "./results/tool-result";
import { messageText, type AssistantUIMessage } from "./types";
import { cn } from "cn";

/**
 * One turn.
 *
 * The visitor's words sit in a bubble and the assistant's do not. That
 * asymmetry is deliberate: a bubble is a quotation, and it is the right frame
 * for the short thing someone typed, but it is the wrong frame for an answer
 * that contains project cards and a timeline. Giving the assistant the full
 * column lets its results be laid out as the portfolio's own components
 * rather than squeezed inside a speech balloon.
 *
 * Parts render in the order the model produced them, so a sentence, a card
 * and the sentence after it stay in the sequence that makes them read as one
 * answer.
 */

const actionButton =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border border-transparent px-2.5 text-[0.6875rem] font-medium text-muted-foreground transition-colors hover:border-border/70 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      className={actionButton}
      onClick={() => {
        void navigator.clipboard
          .writeText(text)
          .then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          })
          .catch(() => setCopied(false));
      }}
    >
      {copied ? (
        <CheckIcon className="size-3 text-phase-accent" aria-hidden />
      ) : (
        <CopyIcon className="size-3" aria-hidden />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function ChatMessage({
  message,
  isLast,
  streaming,
  showActions,
  onRegenerate,
}: {
  message: AssistantUIMessage;
  isLast: boolean;
  streaming: boolean;
  showActions: boolean;
  onRegenerate: () => void;
}) {
  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md border border-phase-accent/25 bg-phase-accent-soft/70 px-4 py-2.5 text-[0.9375rem]/7 break-words whitespace-pre-wrap text-foreground shadow-[var(--elev-1)]">
          {messageText(message)}
        </div>
      </li>
    );
  }

  if (message.role !== "assistant") return null;

  const text = messageText(message);
  const hasContent = message.parts.some(
    (part) => (part.type === "text" && part.text.trim()) || isToolUIPart(part),
  );

  return (
    <li className="group/turn">
      <div className="mb-2 flex items-center gap-2">
        <span
          aria-hidden
          className="grid size-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary to-phase-accent text-primary-foreground shadow-[var(--elev-1)] ring-1 ring-foreground/10 ring-inset"
        >
          <SparklesIcon className="size-3" />
        </span>
        <span className="eyebrow text-muted-foreground/70">Assistant</span>
      </div>

      <div className="flex flex-col gap-3.5 sm:pl-8">
        {message.parts.map((part, index) => {
          if (part.type === "text") {
            if (!part.text.trim()) return null;
            return (
              <Markdown
                key={`text-${index}`}
                className="text-[0.9375rem]/7 text-foreground"
              >
                {part.text}
              </Markdown>
            );
          }
          if (isToolUIPart(part) && part.type !== "dynamic-tool") {
            return (
              <ToolResult key={part.toolCallId} part={part as AssistantToolPart} />
            );
          }
          return null;
        })}

        {/* The caret is the only sign that more is coming once a tool card has
            landed and the model is composing the sentence after it. */}
        {streaming && isLast ? (
          <span aria-hidden className={cn("chat-caret", !hasContent && "mt-1")} />
        ) : null}

        {showActions ? (
          <div className="-ml-2.5 flex items-center gap-1 transition-opacity [@media(hover:hover)]:opacity-0 duration-200 group-focus-within/turn:opacity-100 group-hover/turn:opacity-100 focus-within:opacity-100">
            <CopyButton text={text} />
            <button type="button" className={actionButton} onClick={onRegenerate}>
              <RotateCcwIcon className="size-3" aria-hidden />
              Retry
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
