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
import { ArrowDownIcon, PlusIcon } from "lucide-react";
import { cn } from "cn";
import { SiteMotion } from "@/components/public/site-motion";
import { WorkMap } from "@/components/public/work-map";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { isAssistantModelId, type AssistantModelId } from "@/lib/assistant-models";
import type { AssistantPublicConfig } from "@/lib/assistant-public";
import type { WorkMapData } from "@/lib/work-map";
import { nodesMentioned } from "@/lib/work-map-match";
import { ChatComposer } from "./chat-composer";
import { parseChatFailure, type ChatFailure } from "./chat-failure";
import { ChatMessage } from "./chat-message";
import { ChatNotice } from "./chat-notice";
import { clearThread, loadModelId, loadThread, saveModelId, saveThread } from "./chat-storage";
import { SuggestionChips } from "./suggestion-chips";
import { messageText, toWireMessages, type AssistantUIMessage } from "./types";

/**
 * The assistant, end to end.
 *
 * Five things this component owns that are easy to get wrong:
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
 *
 * 5. **The map follows the conversation.** Whatever the latest exchange names
 *    is lit on it, from the visitor's question the moment it is sent and then
 *    from the answer as it streams. It reads what is already on screen, so it
 *    can never claim a connection the answer did not make.
 */

/** Everything the latest question and its answer have put on screen, as one string. */
function latestExchange(messages: AssistantUIMessage[]): string {
  let start = messages.length - 1;
  while (start > 0 && messages[start]?.role !== "user") start -= 1;
  return messages
    .slice(Math.max(start, 0))
    .flatMap((message) => [
      messageText(message),
      ...message.parts.map((part) =>
        "output" in part && part.output !== undefined ? JSON.stringify(part.output) : "",
      ),
    ])
    .join("\n");
}

/** How close to the bottom still counts as "following along", in pixels. */
const PIN_THRESHOLD = 96;

type Props = {
  config: AssistantPublicConfig;
  /** Full name, for the header and labels. */
  ownerName: string;
  /** First name, for the input placeholder. */
  ownerShortName: string;
  /** The portfolio, laid out. See `@/lib/work-map`. */
  map: WorkMapData;
  /** Server-rendered opening screen. Replaced by the thread once it has one. */
  intro: ReactNode;
};

export function AssistantChat({ config, ownerName, ownerShortName, map, intro }: Props) {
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

  const hasThread = messages.length > 0;

  // The opening screen is read from the top, so it is put there once, when it
  // appears. This must not depend on `pinned`: that changes while the visitor
  // scrolls, and would throw them back up.
  useEffect(() => {
    if (!hasThread) scrollRef.current?.scrollTo({ top: 0 });
  }, [hasThread]);

  useEffect(() => {
    if (hasThread && pinned) scrollToBottom();
  }, [messages, status, hasThread, pinned, scrollToBottom]);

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

  const hasMap = map.nodes.length > 0;
  // The opening screen brings its own h1. Once a thread replaces it, the name is the heading.
  const Name = hasThread ? "h1" : "p";
  const lastIndex = messages.length - 1;
  const lit = useMemo(() => nodesMentioned(map.nodes, latestExchange(messages)), [map.nodes, messages]);

  return (
    <div data-scope="public" className="flex h-dvh flex-col overflow-hidden bg-phase-bg">
      {/* Also tells the <head> failsafe that the client bundle arrived. */}
      <SiteMotion />

      <header className="shrink-0 border-b">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <Name className="wide min-w-0 truncate text-lg">{ownerName}</Name>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {hasThread ? (
              <button type="button" onClick={startNewChat} className="action action-small">
                <PlusIcon className="size-4" aria-hidden />
                <span className="sr-only sm:not-sr-only">New chat</span>
              </button>
            ) : null}
            <Link href="/classic" className="action action-small">
              <span className="max-sm:capitalize">
                <span className="hidden sm:inline">Full </span>portfolio
              </span>
            </Link>
            <ThemeSwitcher compact />
          </div>
        </div>
      </header>

      <div className={cn("grid min-h-0 flex-1", hasMap && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]")}>
        {/* --- Conversation --- */}
        <div className="flex min-h-0 min-w-0 flex-col">
          <div ref={scrollRef} onScroll={handleScroll} className="chat-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-10 sm:px-6 lg:px-10 lg:pt-12">
              {hasThread ? (
                <ol aria-live="polite" aria-label={`Conversation about ${ownerName}`} className="flex flex-col gap-8">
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
                <>
                  {intro}
                  <SuggestionChips suggestions={config.suggestions} onPick={pickSuggestion} />
                  <WorkMap
                    data={map}
                    hint="Tap a word to ask about it."
                    onAsk={pickSuggestion}
                    className="mt-12 lg:hidden"
                    fieldClassName="h-[32.5rem] sm:h-[37.5rem]"
                  />
                </>
              )}

              {status === "submitted" ? (
                <p className="mt-8 font-semibold text-muted-foreground">
                  Reading the portfolio
                  <span aria-hidden className="chat-ellipsis" />
                </p>
              ) : null}

              {failure ? (
                <div className="mt-8">
                  <ChatNotice failure={failure} onRetry={retry} onChooseModel={() => setPickerOpen(true)} />
                </div>
              ) : null}
            </div>
          </div>

          {/* --- Composer --- */}
          <div className="relative mx-auto w-full max-w-3xl shrink-0 px-4 pb-4 sm:px-6 lg:px-10 lg:pb-8">
            {hasThread && !pinned ? (
              <button
                type="button"
                onClick={() => {
                  setPinned(true);
                  scrollToBottom(true);
                }}
                className="action action-solid action-small absolute -top-12 left-1/2 -translate-x-1/2"
              >
                <ArrowDownIcon className="size-4" aria-hidden />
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

        {/* --- Map --- */}
        {hasMap ? (
          <aside
            aria-label="Map of the portfolio"
            className="hidden min-h-0 overflow-y-auto bg-card px-10 pt-10 pb-6 [--map-surface:var(--phase-lift)] lg:block"
          >
            <WorkMap
              data={map}
              hint={
                hasThread
                  ? "Lit words are what this answer is about. Select any word to ask about it."
                  : "Everything in the portfolio, placed by what it shares. Select a word to ask about it."
              }
              lit={lit}
              onAsk={pickSuggestion}
              className="min-h-full"
              fieldClassName="flex-1"
            />
          </aside>
        ) : null}
      </div>
    </div>
  );
}
