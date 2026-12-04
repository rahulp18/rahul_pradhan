"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { CheckIcon, ChevronRightIcon } from "lucide-react";
import {
  selectAvailable,
  selectGuideLine,
  selectGuideLocation,
  selectGuideMode,
  selectLastVisited,
  selectScript,
  useTourStore,
} from "@/store/tour-store";
import { firstNameOf, questionFor } from "@/three/robot/guide-copy";
import { chipsFor, type Chip } from "@/three/robot/guide-options";
import { speechBubbleAnchor } from "@/three/robot/robot-pose";
import { STATIONS } from "@/three/stations";
import { STATION_ORDER, type StationAvailability } from "@/store/tour-logic";
import {
  cancelSpeech,
  getVoiceEnabled,
  getVoiceEnabledServer,
  isVoiceSupported,
  SPEECH_SAFETY_CAP_MS,
  speak,
  subscribeVoice,
} from "./voice";
import { autoAdvanceDelay, buildRevealTimes, revealedCount, toGraphemes } from "@/three/robot/typewriter";

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(cb: () => void): () => void {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReduced = () => window.matchMedia(reducedQuery).matches;

/**
 * DOM speech bubble. The canvas positions the wrapper (transform) every frame; this component owns the
 * content. Guide lines are plain text rendered as React text nodes.
 *
 * Accessibility: ONE persistent sr-only live region (outside the positioned, possibly hidden wrapper) receives
 * each whole line; the animated text is aria-hidden. The Continue button stays mounted across lines so keyboard
 * focus is not lost.
 */
export function SpeechBubble({ fullName }: { fullName: string }) {
  const mode = useTourStore(selectGuideMode);
  const location = useTourStore(selectGuideLocation);
  const lineIndex = useTourStore(selectGuideLine);
  const script = useTourStore(selectScript);
  const available = useTourStore(selectAvailable);
  const lastVisited = useTourStore(selectLastVisited);

  const talking = mode === "talking" && location !== "home";
  const station = location === "home" ? null : script[location];
  const line = talking && station ? (station.lines[lineIndex] ?? "") : "";

  const asking = mode === "asking";
  const labels = LABELS;
  const options = asking ? chipsFor({ location }, lastVisited, available, labels) : null;
  const question = options ? questionFor(options.question, firstNameOf(fullName)) : "";
  const announce = line || question;

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      {line && station ? (
        <BubbleBody
          lineKey={`${location}-${lineIndex}`}
          title={station.title}
          text={line}
          isLast={lineIndex >= station.lines.length - 1}
        />
      ) : null}
      {options ? (
        <AskBody
          // A new question (different place/kind) remounts: typing restarts and "Pick another" collapses.
          key={`${location}-${options.question}`}
          title={station ? station.title : "Your guide"}
          text={question}
          chips={options.chips}
          extra={options.extra}
          atHome={location === "home"}
          available={available}
        />
      ) : null}
    </>
  );
}

const LABELS = Object.fromEntries(STATION_ORDER.map((id) => [id, STATIONS[id].label])) as Record<
  (typeof STATION_ORDER)[number],
  string
>;

/**
 * Positioned wrapper shared by both bubble kinds: registers itself for the canvas to position, tracks its size,
 * and hands focus to a HUD control if it closes while focus is inside it.
 */
function BubbleFrame({
  wide,
  onHold,
  children,
}: {
  wide: boolean;
  onHold: (held: boolean) => void;
  children: ReactNode;
}) {
  const observer = useRef<ResizeObserver | null>(null);
  const root = useRef<HTMLDivElement | null>(null);

  const setWrapper = useCallback((el: HTMLDivElement | null) => {
    root.current = el;
    observer.current?.disconnect();
    observer.current = null;
    speechBubbleAnchor.el = el;
    if (!el) return;
    speechBubbleAnchor.width = el.offsetWidth;
    speechBubbleAnchor.height = el.offsetHeight;
    if (typeof ResizeObserver !== "undefined") {
      observer.current = new ResizeObserver(() => {
        speechBubbleAnchor.width = el.offsetWidth;
        speechBubbleAnchor.height = el.offsetHeight;
      });
      observer.current.observe(el);
    }
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    return () => {
      if (el && el.contains(document.activeElement)) {
        const target = document.querySelector<HTMLElement>(
          'nav[aria-label="Tour controls"] button:not([disabled])',
        );
        target?.focus();
      }
    };
  }, []);

  return (
    <div
      ref={setWrapper}
      // Positioned from inside the canvas; hidden until the first frame places it.
      style={{ visibility: "hidden" }}
      className={`pointer-events-none absolute top-0 left-0 z-[35] ${
        wide ? "w-[min(340px,calc(100vw-2rem))] sm:w-[380px]" : "w-[min(260px,calc(100vw-2rem))] sm:w-[320px]"
      }`}
    >
      <div
        onPointerEnter={() => onHold(true)}
        onPointerLeave={() => onHold(false)}
        onFocus={() => onHold(true)}
        onBlur={() => onHold(false)}
        className="pointer-events-auto animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
      >
        <div className="relative rounded-2xl border border-phase-accent/40 bg-background p-4 pr-3 text-foreground shadow-xl">
          {children}
          {/* Tail pointing down at the robot; x follows the anchor (set by the canvas as --tail-x). */}
          <span
            aria-hidden
            style={{ left: "calc(var(--tail-x, 50%) - 8px)" }}
            className="absolute -bottom-2 size-4 rotate-45 border-r border-b border-phase-accent/40 bg-background"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Optional narration for the text now showing. Cancels on text change, unmount (leaving
 * talking/asking, any GO_TO), toggle-off, and tab hide.
 *
 * `narrating` is the important one: it is true only while speech is actually in flight. When
 * `speak()` reports `"queued"` (Chrome holds `speak()` until the page has a user activation) or
 * `"unsupported"`, `end` will never fire, so the caller must NOT wait on it.
 */
function useNarration(
  textKey: string,
  text: string,
): { voiceOn: boolean; narrating: React.RefObject<boolean>; spoken: boolean } {
  const supported = useSyncExternalStore(subscribeVoice, isVoiceSupported, getVoiceEnabledServer);
  const stored = useSyncExternalStore(subscribeVoice, getVoiceEnabled, getVoiceEnabledServer);
  const voiceOn = supported && stored;
  const [spokenKey, setSpokenKey] = useState<string | null>(null);
  // A ref, not state: `speak()` reports synchronously, and this effect is declared before the
  // auto-advance one, so the flag is already correct when that effect reads it on the same change.
  const narrating = useRef(false);

  useEffect(() => {
    if (!voiceOn) {
      narrating.current = false;
      return;
    }
    cancelSpeech();
    narrating.current = speak(text, { onEnd: () => setSpokenKey(textKey) }) === "speaking";
    const onHide = () => {
      if (document.visibilityState === "hidden") cancelSpeech();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      narrating.current = false;
      cancelSpeech();
    };
  }, [voiceOn, textKey, text]);

  return { voiceOn, narrating, spoken: spokenKey === textKey };
}

function BubbleBody({
  lineKey,
  title,
  text,
  isLast,
}: {
  lineKey: string;
  title: string;
  text: string;
  isLast: boolean;
}) {
  const skipFn = useRef<(() => void) | null>(null);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const typing = doneKey !== lineKey;
  const total = useMemo(() => toGraphemes(text).length, [text]);
  const { voiceOn, narrating, spoken } = useNarration(lineKey, text);

  // Tell the head-bob whether text is still being typed.
  useEffect(() => {
    useTourStore.getState().setSpeechTyping(typing);
    return () => useTourStore.getState().setSpeechTyping(false);
  }, [typing]);

  const advance = useCallback(() => {
    useTourStore.getState().dispatchGuide({ type: "NEXT_LINE" });
  }, []);

  // Auto-advance after the line is fully shown; paused while hovered, focused, or the tab is hidden.
  // Voice on and actually speaking: wait for `end`, then a short beat, with a 15 s safety cap in case
  // `end` never fires. If speech was only queued (no user activation yet) or is unsupported, fall back
  // to the reading-time delay: waiting on an `end` that can never arrive would stall every line.
  useEffect(() => {
    if (typing || held) return;
    let timer = 0;
    const base = autoAdvanceDelay(total);
    const delay = !voiceOn || !narrating.current ? base : spoken ? 600 : Math.max(base, SPEECH_SAFETY_CAP_MS);
    const arm = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      timer = window.setTimeout(advance, delay);
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [typing, held, total, advance, lineKey, voiceOn, narrating, spoken]);

  const onContinue = () => {
    if (typing) skipFn.current?.();
    else advance();
  };

  return (
    <BubbleFrame wide={false} onHold={setHeld}>
      <p className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-phase-accent uppercase">{title}</p>
      <div className="flex items-end gap-2">
        <TypedLine
          key={lineKey}
          text={text}
          onDone={() => setDoneKey(lineKey)}
          registerSkip={(fn) => {
            skipFn.current = fn;
          }}
        />
        <button
          type="button"
          onClick={onContinue}
          aria-label={isLast ? "Done" : "Next line"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-phase-accent text-phase-accent-foreground outline-none transition hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {isLast ? <CheckIcon className="size-5" aria-hidden /> : <ChevronRightIcon className="size-5" aria-hidden />}
        </button>
      </div>
    </BubbleFrame>
  );
}

const chipBase =
  "inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";
const chipPrimary = "border-transparent bg-phase-accent text-phase-accent-foreground hover:opacity-90";
const chipOutline = "border-border bg-background text-foreground hover:bg-muted";

function chipLabel(chip: Chip): string {
  switch (chip.kind) {
    case "station":
      return chip.label;
    case "tour":
      return "Show me around";
    case "overview":
      return chip.primary ? "Back to overview" : "Overview";
    case "more":
      return "Pick another";
  }
}

function AskBody({
  title,
  text,
  chips,
  extra,
  atHome,
  available,
}: {
  title: string;
  text: string;
  chips: Chip[];
  extra: Chip[];
  atHome: boolean;
  available: StationAvailability;
}) {
  const [expanded, setExpanded] = useState(false);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  useNarration(`${title}-${text}`, text);

  const run = (chip: Chip) => {
    const s = useTourStore.getState();
    if (chip.kind === "station") s.goToStation(chip.id, { focusPanel: true });
    else if (chip.kind === "tour") {
      const first = STATION_ORDER.find((id) => available[id]);
      if (first) s.goToStation(first);
    } else if (chip.kind === "overview") s.goToOverview();
    else setExpanded((v) => !v);
  };

  const renderChips = (list: Chip[]) =>
    list.map((chip, i) => {
      const primary = chip.kind === "tour" || ((chip.kind === "station" || chip.kind === "overview") && chip.primary === true);
      return (
        <button
          key={chip.kind === "station" ? `station-${chip.id}` : chip.kind}
          type="button"
          onClick={() => run(chip)}
          aria-expanded={chip.kind === "more" ? expanded : undefined}
          aria-controls={chip.kind === "more" ? "guide-more-chips" : undefined}
          style={reduced ? undefined : { animationDelay: `${i * 30}ms` }}
          className={`${chipBase} ${primary ? chipPrimary : chipOutline} animate-in fade-in slide-in-from-bottom-1 fill-mode-backwards duration-150 motion-reduce:animate-none`}
        >
          {chipLabel(chip)}
        </button>
      );
    });

  return (
    <BubbleFrame wide onHold={noopHold}>
      <p className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-phase-accent uppercase">{title}</p>
      <TypedLine text={text} onDone={noopHold} registerSkip={noopHold} />
      <div role="group" aria-label="Where to go" className="mt-3 flex flex-wrap gap-2">
        {renderChips(chips)}
      </div>
      {expanded && extra.length > 0 ? (
        <div id="guide-more-chips" role="group" aria-label="More places" className="mt-2 flex flex-wrap gap-2">
          {renderChips(extra)}
        </div>
      ) : null}
      {atHome ? (
        <p className="mt-3 text-xs text-muted-foreground">
          <Link
            href="/classic"
            className="underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Prefer reading? Open the classic view
          </Link>
        </p>
      ) : null}
    </BubbleFrame>
  );
}

function noopHold(): void {}

/** The animated text (aria-hidden). Remounts per line; the wrapper and button do not. */
function TypedLine({
  text,
  onDone,
  registerSkip,
}: {
  text: string;
  onDone: () => void;
  registerSkip: (fn: () => void) => void;
}) {
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const graphemes = useMemo(() => toGraphemes(text), [text]);
  const times = useMemo(() => buildRevealTimes(graphemes), [graphemes]);
  const total = graphemes.length;
  const [shown, setShown] = useState(() => (getReduced() ? total : 0));
  const skipped = useRef(false);
  const visibleCount = reduced ? total : shown;
  const typing = visibleCount < total;

  // Typewriter: elapsed-time driven (frame-rate independent), at most one React update per frame.
  useEffect(() => {
    if (reduced || total === 0) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const count = skipped.current ? total : revealedCount(times, now - start);
      setShown((prev) => (prev === count ? prev : count));
      if (count < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, times, total]);

  useEffect(() => {
    registerSkip(() => {
      skipped.current = true;
      setShown(total);
    });
  }, [registerSkip, total]);

  useEffect(() => {
    if (!typing) onDone();
  }, [typing, onDone]);

  const visible = graphemes.slice(0, visibleCount).join("");
  const rest = graphemes.slice(visibleCount).join("");
  return (
    <p className="min-w-0 flex-1 text-sm leading-6 break-words sm:text-base sm:leading-7" aria-hidden="true">
      <span>{visible}</span>
      {typing ? (
        <span className="ml-px inline-block h-[1.05em] w-0.5 translate-y-[0.15em] animate-pulse bg-phase-accent motion-reduce:animate-none" />
      ) : null}
      <span className="invisible">{rest}</span>
    </p>
  );
}
