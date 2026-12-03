"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CheckIcon, ChevronRightIcon } from "lucide-react";
import {
  selectGuideLine,
  selectGuideLocation,
  selectGuideMode,
  selectScript,
  useTourStore,
} from "@/store/tour-store";
import { speechBubbleAnchor } from "@/three/robot/robot-pose";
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
export function SpeechBubble() {
  const mode = useTourStore(selectGuideMode);
  const location = useTourStore(selectGuideLocation);
  const lineIndex = useTourStore(selectGuideLine);
  const script = useTourStore(selectScript);

  const talking = mode === "talking" && location !== "home";
  const station = location === "home" ? null : script[location];
  const text = talking && station ? (station.lines[lineIndex] ?? "") : "";

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {text}
      </p>
      {text && station ? (
        <BubbleBody
          lineKey={`${location}-${lineIndex}`}
          title={station.title}
          text={text}
          isLast={lineIndex >= station.lines.length - 1}
        />
      ) : null}
    </>
  );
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
  const observer = useRef<ResizeObserver | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const skipFn = useRef<(() => void) | null>(null);
  const [doneKey, setDoneKey] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const typing = doneKey !== lineKey;
  const total = useMemo(() => toGraphemes(text).length, [text]);

  // Callback ref: registers the element for the canvas to position and tracks its size.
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

  // If the bubble closes while focus is inside it, hand focus to a HUD control instead of dropping to <body>.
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

  // Tell the head-bob whether text is still being typed.
  useEffect(() => {
    useTourStore.getState().setSpeechTyping(typing);
    return () => useTourStore.getState().setSpeechTyping(false);
  }, [typing]);

  const advance = useCallback(() => {
    useTourStore.getState().dispatchGuide({ type: "NEXT_LINE" });
  }, []);

  // Auto-advance after the line is fully shown; paused while hovered, focused, or the tab is hidden.
  useEffect(() => {
    if (typing || held) return;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      timer = window.setTimeout(advance, autoAdvanceDelay(total));
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [typing, held, total, advance, lineKey]);

  const onContinue = () => {
    if (typing) skipFn.current?.();
    else advance();
  };

  return (
    <div
      ref={setWrapper}
      // Positioned from inside the canvas; hidden until the first frame places it.
      style={{ visibility: "hidden" }}
      className="pointer-events-none absolute top-0 left-0 z-[35] w-[min(260px,calc(100vw-2rem))] sm:w-[320px]"
    >
      <div
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        className="pointer-events-auto animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
      >
        <div className="relative rounded-2xl border border-phase-accent/40 bg-background p-4 pr-3 text-foreground shadow-xl">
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
