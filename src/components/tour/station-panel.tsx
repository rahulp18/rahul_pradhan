"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon, PanelRightOpenIcon } from "lucide-react";
import { STATION_ORDER, stationNumber, type StationId } from "@/store/tour-logic";
import {
  selectPanelCollapsed,
  selectPanelStation,
  selectScript,
  useTourStore,
} from "@/store/tour-store";
import { panelObstacle } from "@/three/robot/robot-pose";
import { STATIONS } from "@/three/stations";

/** Space the bottom HUD bar occupies (see speech-anchor). The panel docks above it. */
const BOTTOM_HUD = 104;
const DOCK_RIGHT = 24;

const iconButton =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Station content panel (a non-modal region, not a dialog: the scene and HUD stay usable). The content is
 * rendered on the server and arrives as `panels`. Docked right from 1024 px, a bottom sheet below that (a peek
 * below 640 px). Solid `bg-background` guarantees AA contrast in every phase and mode.
 */
export function StationPanel({ panels }: { panels: Partial<Record<StationId, ReactNode>> }) {
  const station = useTourStore(selectPanelStation);
  const content = station ? panels[station] : null;
  if (!station || !content) return null;
  // Keyed: a station change unmounts the old panel at once (no exit animation) and animates the new one.
  return (
    <PanelShell key={station} station={station}>
      {content}
    </PanelShell>
  );
}

function PanelShell({ station, children }: { station: StationId; children: ReactNode }) {
  const collapsed = useTourStore(selectPanelCollapsed);
  const script = useTourStore(selectScript);
  const root = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const headingId = useId();
  const bodyId = useId();

  const title = script[station].title || STATIONS[station].label;
  const label = STATIONS[station].label;

  // Below 640 px the sheet starts as a peek.
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) useTourStore.getState().setPanelCollapsed(true);
  }, []);

  // A chip click asked for focus: move it to the heading once, then clear the flag. Otherwise never move focus.
  useEffect(() => {
    const s = useTourStore.getState();
    if (s.focusPanelOnOpen) {
      heading.current?.focus({ preventScroll: true });
      s.clearFocusPanel();
    }
  }, []);

  // Publish the on-screen rect so the speech bubble stays clear of the panel.
  const publish = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    // Computed from layout sizes, not getBoundingClientRect, so the slide-in transform doesn't skew it.
    panelObstacle.dock = desktop ? "right" : "bottom";
    panelObstacle.left = window.innerWidth - DOCK_RIGHT - el.offsetWidth;
    panelObstacle.top = window.innerHeight - BOTTOM_HUD - el.offsetHeight;
    panelObstacle.visible = !(desktop && useTourStore.getState().panelCollapsed);
  }, []);

  useEffect(() => {
    publish();
    const el = root.current;
    const ro = typeof ResizeObserver !== "undefined" && el ? new ResizeObserver(publish) : null;
    if (el) ro?.observe(el);
    window.addEventListener("resize", publish);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", publish);
      panelObstacle.visible = false;
    };
  }, [publish, collapsed]);

  // Soft fade mask only while more content is below.
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
  }, []);
  useEffect(() => {
    measure();
    const el = scroller.current;
    const ro = typeof ResizeObserver !== "undefined" && el ? new ResizeObserver(measure) : null;
    if (el) ro?.observe(el);
    return () => ro?.disconnect();
  }, [measure, collapsed]);

  const toggle = () => useTourStore.getState().setPanelCollapsed(!collapsed);

  return (
    <section
      ref={root}
      aria-labelledby={headingId}
      className={[
        "panel-enter fixed z-[36] flex flex-col overflow-hidden border bg-background text-foreground shadow-2xl",
        // Bottom sheet below 1024 px; docked right at >= 1024 px.
        "inset-x-4 bottom-[104px] rounded-3xl",
        collapsed
          ? "max-h-24 lg:inset-x-auto lg:right-6 lg:max-h-none lg:w-auto lg:rounded-full"
          : "max-h-[min(60dvh,calc(100dvh-180px))] lg:inset-x-auto lg:right-6 lg:max-h-[calc(100dvh-180px)] lg:w-[min(440px,36vw)]",
      ].join(" ")}
    >
      <header
        className={`flex items-center justify-between gap-2 ${
          collapsed ? "px-4 py-2 lg:p-1" : "border-b px-4 py-2 sm:px-5"
        }`}
      >
        <div className={`min-w-0 ${collapsed ? "lg:sr-only" : ""}`}>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-phase-accent uppercase">
            Station {stationNumber(station)}/{STATION_ORDER.length}
          </p>
          <h2
            id={headingId}
            ref={heading}
            tabIndex={-1}
            className="truncate text-lg font-semibold tracking-tight outline-none focus-visible:underline"
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          className={`${iconButton} shrink-0`}
        >
          {collapsed ? (
            <>
              <PanelRightOpenIcon className="hidden size-4 lg:block" aria-hidden />
              <ChevronUpIcon className="size-4 lg:hidden" aria-hidden />
              <span className="lg:hidden">Show details</span>
              <span className="hidden lg:inline">Show {label}</span>
            </>
          ) : (
            <>
              <ChevronDownIcon className="size-4" aria-hidden />
              <span>Hide</span>
              <span className="sr-only"> {title} details</span>
            </>
          )}
        </button>
      </header>
      <div
        id={bodyId}
        ref={scroller}
        hidden={collapsed}
        onScroll={measure}
        data-panel-body
        style={
          moreBelow
            ? { maskImage: "linear-gradient(to bottom, #000 calc(100% - 36px), transparent)" }
            : undefined
        }
        className="panel-stagger min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
      >
        {children}
      </div>
    </section>
  );
}
