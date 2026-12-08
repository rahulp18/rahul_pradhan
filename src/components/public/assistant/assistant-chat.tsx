"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type UIEvent,
} from "react";
import Link from "next/link";
import { DefaultChatTransport } from "ai";
import { useChat } from "@ai-sdk/react";
import { ArrowDownIcon, ArrowRightIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { SiteMotion } from "@/components/public/site-motion";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { isAssistantModelId, type AssistantModelId } from "@/lib/assistant-models";
import type { AssistantPublicConfig } from "@/lib/assistant-public";
import { ChatComposer } from "./chat-composer";
import { parseChatFailure, type ChatFailure } from "./chat-failure";
import { ChatMessage } from "./chat-message";
import { ChatNotice } from "./chat-notice";
import { clearThread, loadModelId, loadThread, saveModelId, saveThread } from "./chat-storage";
import { SuggestionChips } from "./suggestion-chips";
import { toWireMessages, type AssistantUIMessage } from "./types";

/**
 * The assistant, end to end.
 *
 * Four things this component owns that are easy to get wrong:
 *
 * 1. **The wire format.** `useChat` keeps rich UI messages with tool parts in
 *    them; the route accepts a role and a string. `prepareSendMessagesRequest`
 *    is where the two meet, and it reads the model id through a ref so that
 *    changing the model mid-conversation applies to the next request without
 *    rebuilding the transport and losing the thread.
 *
 * 2. **Restoring without a hydration mismatch.** The thread lives in
 *    `sessionStorage`, which the server cannot see. Reading it during render
 *    would make the first client paint disagree with the server's HTML, so it
 *    is read in an effect: the empty state renders once, then the conversation
 *    replaces it on the next frame.
 *
 * 3. **Scroll that yields.** Following the stream is right until the visitor
 *    scrolls up to re-read something, at which point yanking them back down is
 *    hostile. Auto-scroll is therefore conditional on being near the bottom,
 *    and a button offers the way back rather than taking it.
 *
 * 4. **Failures are state, not text.** Every one of them carries an action -
 *    pick another model, wait, retry, or read the written portfolio - and the
 *    visitor's question stays on screen so nothing has to be retyped.
 */

/** How close to the bottom still counts as "following along", in pixels. */
const PIN_THRESHOLD = 96;

type Props = {
  config: AssistantPublicConfig;
  /** Full name, for the header and labels. */
  ownerName: string;
  /** First name, for the input placeholder. */
  ownerShortName: string;
  /** Server-rendered opening screen. Replaced by the thread once it has one. */
  intro: ReactNode;
};

export function AssistantChat({ config, ownerName, ownerShortName, intro }: Props) {
  const [input, setInput] = useState("");
  const [modelId, setModelId] = useState<AssistantModelId>(config.defaultModelId);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [failure, setFailure] = useState<ChatFailure | null>(null);
  const [restored, setRestored] = useState(false);
  const [pinned, setPinned] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const restoredRef = useRef(false);

  /*
   * The transport is built once and must not be rebuilt when the model
   * changes - a new transport would restart the chat and take the thread with
   * it. The model therefore travels with each call, as request body options,
   * and is re-read here rather than captured in a closure.
   *
   * It is re-validated against the allowlist on the way past, so an id that
   * somehow got out of step can only ever become "use the site default"; the
   * server checks it again regardless.
   */
  const transport = useMemo(
    () =>
      new DefaultChatTransport<AssistantUIMessage>({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => {
          const requested: unknown = body?.modelId;
          return {
            body: {
              modelId: isAssistantModelId(requested) ? requested : undefined,
              messages: toWireMessages(messages),
            },
          };
        },
      }),
    [],
  );

  const { messages, setMessages, sendMessage, regenerate, stop, status, clearError } =
    useChat<AssistantUIMessage>({
      id: "portfolio-assistant",
      transport,
      // Without this the component re-renders on every token of every stream.
      throttle: 60,
      onError: (error) => setFailure(parseChatFailure(error)),
    });

  const busy = status === "submitted" || status === "streaming";

  /* --- Restore ---------------------------------------------------------- */

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const stored = loadThread();
    if (stored && stored.length > 0) setMessages(stored);
    setModelId(loadModelId(config.defaultModelId));
    setRestored(true);
  }, [config.defaultModelId, setMessages]);

  /*
   * Persisted at rest, not per token. Serialising a thread with project cards
   * in it on every frame of a stream is real work for no benefit, and a
   * half-written answer is not worth restoring anyway.
   */
  useEffect(() => {
    if (!restored || busy) return;
    saveThread(messages);
  }, [messages, restored, busy]);

  /*
   * A rate limit expires on its own, and the UI has to notice.
   *
   * The notice card disables the composer, so without this the only way out
   * of a one-minute block would be a page reload - and the visitor has no way
   * to know the minute has passed. The timer clears the failure when the
   * window the server named rolls over, which both re-enables sending and
   * takes the card away.
   */
  useEffect(() => {
    if (failure?.kind !== "rate-limited" || !failure.resetAt) return;
    const delay = Math.max(0, failure.resetAt.getTime() - Date.now()) + 500;
    const timer = window.setTimeout(() => setFailure(null), delay);
    return () => window.clearTimeout(timer);
  }, [failure]);

  /* --- Scrolling -------------------------------------------------------- */

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    const element = event.currentTarget;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    setPinned(distance <= PIN_THRESHOLD);
  }, []);

  const scrollToBottom = useCallback((smooth = false) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    if (!pinned) return;
    scrollToBottom();
  }, [messages, status, pinned, scrollToBottom]);

  /* --- Actions ---------------------------------------------------------- */

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;
      setFailure(null);
      clearError();
      setInput("");
      setPinned(true);
      void sendMessage({ text: trimmed }, { body: { modelId } });
    },
    [busy, clearError, modelId, sendMessage],
  );

  const retry = useCallback(() => {
    if (messages.length === 0 || busy) return;
    setFailure(null);
    clearError();
    setPinned(true);
    // With no id this regenerates the last assistant turn, and re-answers the
    // last user turn when the failure arrived before any answer existed.
    void regenerate({ body: { modelId } });
  }, [busy, clearError, messages.length, modelId, regenerate]);

  const startNewChat = useCallback(() => {
    void stop();
    setMessages([]);
    clearThread();
    setFailure(null);
    clearError();
    setInput("");
    setPinned(true);
    inputRef.current?.focus();
  }, [clearError, setMessages, stop]);

  const pickSuggestion = useCallback((question: string) => {
    setInput(question);
    const element = inputRef.current;
    if (!element) return;
    element.focus();
    // Caret at the end, so the chip reads as a draft to edit rather than as a
    // value that has been filled in for you.
    window.requestAnimationFrame(() => {
      element.setSelectionRange(question.length, question.length);
    });
  }, []);

  const changeModel = useCallback((id: AssistantModelId) => {
    setModelId(id);
    saveModelId(id);
  }, []);

  /* --- Render ----------------------------------------------------------- */

  const hasThread = messages.length > 0;
  const lastIndex = messages.length - 1;
  const initials = ownerName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <div className="relative isolate flex h-dvh flex-col overflow-hidden bg-phase-bg">
      {/* The site's motion runtime. It also tells the <head> failsafe that the
          client bundle arrived - without it `js-motion` is stripped after its
          grace period and the page loses its pointer glow and entrances. */}
      <SiteMotion />
      <div aria-hidden className="aurora aurora-soft -z-10" />
      <div
        aria-hidden
        className="bg-dots pointer-events-none absolute inset-0 -z-10 [--dot-size:24px]"
      />

      {/* --- Bar --- */}
      <header className="relative z-20 shrink-0 border-b border-border/50 bg-phase-bg/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-2.5 sm:px-6">
          <span
            aria-hidden
            className="mono-data grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-phase-accent text-[0.625rem] font-bold tracking-tight text-primary-foreground shadow-[var(--elev-1)] ring-1 ring-foreground/10 ring-inset"
          >
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-tight">{ownerName}</p>
            <p className="mono-data flex items-center gap-1.5 text-[0.5625rem] tracking-wide text-muted-foreground/80 uppercase">
              <span className="status-dot" aria-hidden />
              AI assistant
            </p>
          </div>

          {hasThread ? (
            <button
              type="button"
              onClick={startNewChat}
              className="mono-data inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 px-2.5 text-[0.625rem] tracking-wide text-muted-foreground uppercase transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <PlusIcon className="size-3" aria-hidden />
              <span className="hidden sm:inline">New chat</span>
              <span className="sr-only sm:hidden">Start a new chat</span>
            </button>
          ) : null}

          <Link
            href="/classic"
            className="mono-data inline-flex h-8 items-center gap-1.5 rounded-full border border-phase-accent/30 bg-phase-accent-soft/60 px-2.5 text-[0.625rem] tracking-wide text-phase-accent uppercase transition-colors hover:border-phase-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="hidden sm:inline">Portfolio</span>
            <span className="sm:hidden">CV</span>
            <ArrowRightIcon className="size-3" aria-hidden />
          </Link>

          <ThemeSwitcher compact className="h-8 w-8 sm:w-auto" />
        </div>
      </header>

      {/* --- Conversation --- */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="chat-scroll relative z-10 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-10 sm:px-6">
          {hasThread ? (
            <ol
              aria-live="polite"
              aria-label={`Conversation about ${ownerName}`}
              className="flex flex-col gap-7"
            >
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  isLast={index === lastIndex}
                  streaming={status === "streaming" && index === lastIndex}
                  showActions={
                    message.role === "assistant" && index === lastIndex && status === "ready"
                  }
                  onRegenerate={retry}
                />
              ))}
            </ol>
          ) : (
            <div className="flex flex-col gap-8 pt-4 sm:pt-10">
              {intro}
              <SuggestionChips suggestions={config.suggestions} onPick={pickSuggestion} />
            </div>
          )}

          {status === "submitted" ? (
            <div className="mt-7 flex items-center gap-2">
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-primary to-phase-accent text-primary-foreground shadow-[var(--elev-1)] ring-1 ring-foreground/10 ring-inset"
              >
                <SparklesIcon className="size-3" />
              </span>
              <span className="mono-data text-[0.625rem] tracking-wide text-muted-foreground uppercase">
                Reading the portfolio
                <span aria-hidden className="chat-ellipsis" />
              </span>
            </div>
          ) : null}

          {failure ? (
            <div className="mt-6">
              <ChatNotice
                failure={failure}
                onRetry={retry}
                onChooseModel={() => setPickerOpen(true)}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* --- Composer --- */}
      <div className="relative z-20 shrink-0 bg-gradient-to-t from-phase-bg via-phase-bg to-transparent pt-2">
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-3 sm:px-6 sm:pb-4">
          {hasThread && !pinned ? (
            <button
              type="button"
              onClick={() => {
                setPinned(true);
                scrollToBottom(true);
              }}
              className="absolute -top-9 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border/70 bg-card/90 px-3 py-1.5 text-[0.6875rem] font-medium shadow-[var(--elev-2)] backdrop-blur transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ArrowDownIcon className="size-3" aria-hidden />
              Latest
            </button>
          ) : null}

          <ChatComposer
            value={input}
            onValueChange={setInput}
            onSubmit={() => send(input)}
            onStop={() => void stop()}
            status={status}
            ownerName={ownerShortName}
            models={config.models}
            modelId={modelId}
            onModelChange={changeModel}
            pickerOpen={pickerOpen}
            onPickerOpenChange={setPickerOpen}
            inputRef={inputRef}
            disabled={failure?.kind === "rate-limited" || failure?.kind === "disabled"}
          />
        </div>
      </div>
    </div>
  );
}
