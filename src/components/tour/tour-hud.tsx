"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, CompassIcon, MessageCircleQuestionIcon } from "lucide-react";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { stationNumber, stepStation, STATION_ORDER } from "@/store/tour-logic";
import {
  selectAvailable,
  selectCurrentStation,
  selectGuideMode,
  selectStatus,
  useTourStore,
} from "@/store/tour-store";
import { STATIONS } from "@/three/stations";
import { VoiceToggle } from "./voice-toggle";

const chip =
  "rounded-full border bg-background/85 shadow-md backdrop-blur-md";
const btn =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t.isContentEditable) return true;
  if (t.closest("input, textarea, select")) return true;
  // Menus/dialogs (theme switcher) own the arrow keys.
  return Boolean(t.closest('[role="menu"], [role="dialog"], [role="listbox"]'));
}

export function TourHud({ name }: { name: string }) {
  const current = useTourStore(selectCurrentStation);
  const status = useTourStore(selectStatus);
  const available = useTourStore(selectAvailable);
  const mode = useTourStore(selectGuideMode);
  const ready = status !== "loading";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTypingTarget(e.target)) return;
      const s = useTourStore.getState();
      if (s.status === "loading") return;
      if (e.key === "ArrowRight") s.next();
      else if (e.key === "ArrowLeft") s.prev();
      else if (e.key === "Escape") {
        // One press does exactly one thing: end the speech, or dismiss the question, or go to the overview.
        if (s.guide.mode === "talking") s.dispatchGuide({ type: "SKIP" });
        else if (s.guide.mode === "asking") s.dismissQuestion();
        else s.goToOverview();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const label = current ? STATIONS[current].label : "Overview";
  const position = current ? `${stationNumber(current)}/${STATION_ORDER.length}` : "Tour";
  const prevDisabled = !ready || current === null;
  const nextDisabled = !ready || stepStation(current, 1, available) === current;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div className={`pointer-events-auto flex items-center gap-1 ${chip} py-1 pr-1 pl-4`}>
          <span className="max-w-[32vw] truncate text-sm font-semibold tracking-tight sm:max-w-[40vw]">{name}</span>
          <Link href={current ? `/classic#${current}` : "/classic"} className={`${btn} whitespace-nowrap text-muted-foreground hover:text-foreground`}>
            Skip tour
            <span aria-hidden>→</span>
          </Link>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <VoiceToggle />
          <ThemeSwitcher compact />
        </div>
      </div>

      <nav
        aria-label="Tour controls"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className={`pointer-events-auto flex items-center gap-1 p-1 ${chip}`}>
          <button
            type="button"
            aria-label="Previous station"
            disabled={prevDisabled}
            onClick={() => useTourStore.getState().prev()}
            className={btn}
          >
            <ChevronLeftIcon className="size-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-shrink px-1 text-center sm:min-w-36 sm:px-2">
            <p className="truncate text-sm font-semibold leading-tight">{label}</p>
            <p className="text-xs leading-tight text-muted-foreground tabular-nums">{position}</p>
          </div>
          <button
            type="button"
            aria-label="Next station"
            disabled={nextDisabled}
            onClick={() => useTourStore.getState().next()}
            className={btn}
          >
            <ChevronRightIcon className="size-5" aria-hidden />
          </button>
          <span aria-hidden className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <button
            type="button"
            aria-label="Ask the guide where to go"
            disabled={!ready || (mode !== "idle" && mode !== "asking")}
            onClick={() => {
              const s = useTourStore.getState();
              if (s.guide.mode === "asking") {
                // Already asking: move focus to the first chip.
                document.querySelector<HTMLElement>('[role="group"][aria-label="Where to go"] button')?.focus();
              } else s.askGuide();
            }}
            className={btn}
          >
            <MessageCircleQuestionIcon className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Back to overview"
            disabled={!ready || current === null}
            onClick={() => useTourStore.getState().goToOverview()}
            className={btn}
          >
            <CompassIcon className="size-4" aria-hidden />
            <span className="hidden sm:inline">Overview</span>
          </button>
        </div>
      </nav>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {ready ? `Now viewing: ${label}${current ? `, station ${position}` : ""}` : ""}
      </p>
    </>
  );
}
