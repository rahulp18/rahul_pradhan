"use client";

import { useEffect, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import type { ChatStatus } from "ai";
import { ArrowUpIcon, SquareIcon } from "lucide-react";
import { MAX_MESSAGE_CHARS } from "@/lib/assistant-limits";
import type { AssistantModel, AssistantModelId } from "@/lib/assistant-models";
import { CornerTicks } from "@/components/public/sections/section-shell";
import { ModelPicker } from "./model-picker";
import { cn } from "cn";

/**
 * The input.
 *
 * Three things here are load-bearing rather than decorative. The textarea
 * grows with its content and stops, so a long question is visible while it is
 * being written but can never push the send button off a phone screen. Enter
 * sends and Shift+Enter breaks the line, with the IME guard that stops an
 * Enter which was only confirming a character composition from firing the
 * request. And the counter appears only near the ceiling - a counter that is
 * always on reads as a limit being enforced on you, one that appears at 80%
 * reads as a warning.
 *
 * The disclosure line is not optional. Free OpenRouter endpoints require
 * prompt logging on the account, so a visitor's question genuinely does leave
 * this site, and they are told so before they type rather than after.
 */

/** Grown to fit, then scrolled. About six lines on a phone. */
const MAX_INPUT_HEIGHT = 168;

export function ChatComposer({
  value,
  onValueChange,
  onSubmit,
  onStop,
  status,
  ownerName,
  models,
  modelId,
  onModelChange,
  pickerOpen,
  onPickerOpenChange,
  inputRef,
  disabled = false,
}: {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  status: ChatStatus;
  ownerName: string;
  models: readonly AssistantModel[];
  modelId: AssistantModelId;
  onModelChange: (id: AssistantModelId) => void;
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** True while the visitor is rate limited: the text stays, sending does not. */
  disabled?: boolean;
}) {
  const busy = status === "submitted" || status === "streaming";
  const trimmed = value.trim();
  const tooLong = trimmed.length > MAX_MESSAGE_CHARS;
  const canSend = trimmed.length > 0 && !tooLong && !busy && !disabled;

  // Auto-grow. Reset to 0 first, or the box can only ever get taller.
  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [value, inputRef]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSend) return;
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Mid-composition Enter belongs to the IME, not to us.
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (canSend) onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="panel panel-glass relative overflow-hidden">
      <CornerTicks className="[--tick-inset:0.5rem] [--tick-len:9px]" />

      <div className="flex items-end gap-2 p-2">
        <label htmlFor="assistant-input" className="sr-only">
          Ask a question about {ownerName}
        </label>
        <textarea
          id="assistant-input"
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask about ${ownerName}'s work, skills or availability...`}
          aria-invalid={tooLong || undefined}
          aria-describedby="assistant-input-note"
          autoComplete="off"
          spellCheck
          className="min-h-11 w-full min-w-0 flex-1 resize-none self-center bg-transparent px-2.5 py-2.5 text-base leading-6 sm:text-[0.9375rem] text-foreground outline-none placeholder:text-muted-foreground/60"
          style={{ maxHeight: MAX_INPUT_HEIGHT }}
        />

        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-border/80 bg-card/80 text-foreground transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <SquareIcon className="size-3.5 fill-current" aria-hidden />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full transition duration-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              canSend
                ? "bg-primary text-primary-foreground hover:-translate-y-0.5 hover:bg-primary/90"
                : "cursor-not-allowed border border-border/70 bg-card/60 text-muted-foreground/50",
            )}
          >
            <ArrowUpIcon className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-border/60 px-2 py-1.5">
        <ModelPicker
          models={models}
          value={modelId}
          onChange={onModelChange}
          open={pickerOpen}
          onOpenChange={onPickerOpenChange}
          disabled={busy}
        />

        <p
          id="assistant-input-note"
          className={cn(
            "mono-data min-w-0 flex-1 text-right text-[0.5625rem] tracking-wide uppercase",
            tooLong ? "text-destructive" : "text-muted-foreground/60",
          )}
        >
          {trimmed.length > MAX_MESSAGE_CHARS * 0.8 ? (
            <>
              {trimmed.length} / {MAX_MESSAGE_CHARS}
              {tooLong ? " - too long to send" : ""}
            </>
          ) : (
            <>
              <span className="hidden sm:inline">Answered by a free third-party model. </span>
              Questions leave this site.
            </>
          )}
        </p>
      </div>
    </form>
  );
}
