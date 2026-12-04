"use client";

import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { StationPanel } from "@/components/tour/station-panel";
import { useTourUrl } from "@/components/tour/use-tour-url";
import { SpeechBubble } from "@/components/tour/speech-bubble";
import { TourHud } from "@/components/tour/tour-hud";
import { useTourStore } from "@/store/tour-store";
import type { StationId } from "@/store/tour-logic";
import { LoadingScreen } from "./loading-screen";
import { labelPortal } from "./label-portal";
import type { TourData } from "./tour-data";

// three / R3F / drei / gsap live only behind this lazy, client-only import.
const TourCanvas = dynamic(() => import("./tour-canvas").then((m) => m.TourCanvas), {
  ssr: false,
  loading: () => null,
});

/**
 * Notifies React once, right after mount.
 *
 * `useSyncExternalStore` renders `getServerSnapshot()` (false) through hydration and only re-reads
 * when the store says it changed. A capability probe never "changes", so with a subscribe that
 * never fires the tour stays unmounted on a fresh production load — the landing is all the visitor
 * ever sees. One notification after mount is enough to make React re-read the real snapshot.
 */
function subscribeOnce(onChange: () => void): () => void {
  const id = requestAnimationFrame(onChange);
  return () => cancelAnimationFrame(id);
}

let webglCache: boolean | null = null;
function detectWebGl(): boolean {
  if (webglCache !== null) return webglCache;
  webglCache = probeWebGl();
  return webglCache;
}

function probeWebGl(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Landing element rendered by the server page; hidden from AT/keyboard while the tour covers it. */
const LANDING_ID = "landing-root";
/** If the scene hasn't rendered by then (chunk/GPU failure), drop back to the landing. */
const READY_TIMEOUT_MS = 20000;

class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function TourExperience({
  data,
  panels,
}: {
  data: TourData;
  /** Server-rendered station content, one entry per available station. */
  panels: Partial<Record<StationId, ReactNode>>;
}) {
  // false on the server and during hydration, so the server HTML is always the landing.
  const webgl = useSyncExternalStore(subscribeOnce, detectWebGl, () => false);
  const [failed, setFailed] = useState(false);
  const active = webgl && !failed;

  useEffect(() => {
    if (!active) return;
    const store = useTourStore.getState();
    store.reset();
    store.setAvailable(data.available);
    store.setGuideScript(data.guide);
    const landing = document.getElementById(LANDING_ID);
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    landing?.setAttribute("inert", "");
    landing?.setAttribute("aria-hidden", "true");
    root.style.overflow = "hidden";
    const timeout = window.setTimeout(() => {
      if (useTourStore.getState().status === "loading") setFailed(true);
    }, READY_TIMEOUT_MS);
    return () => {
      window.clearTimeout(timeout);
      landing?.removeAttribute("inert");
      landing?.removeAttribute("aria-hidden");
      root.style.overflow = prevOverflow;
      // The store is a module singleton: reset so a return visit goes through loading again.
      useTourStore.getState().reset();
    };
  }, [active, data.available, data.guide]);

  // After the effect above (it resets the store and sets availability first).
  useTourUrl(active);

  if (!active) return null;

  return (
    <div className="fade-in-0 animate-in fixed inset-0 z-30 h-dvh overflow-hidden bg-phase-bg duration-300 motion-reduce:animate-none">
      <CanvasBoundary onError={() => setFailed(true)}>
        <TourCanvas />
      </CanvasBoundary>
      <div
        ref={(el) => {
          labelPortal.current = el;
        }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      />
      <LoadingScreen name={data.fullName} />
      {/* After the overlay in DOM order and with a higher z-index: "Skip tour" is never covered. */}
      <TourHud name={data.fullName} />
      {/* After the HUD in DOM order: Tab reaches it after the HUD controls. Positioned from the canvas. */}
      <SpeechBubble fullName={data.fullName} />
      {/* After the bubble in DOM order: Tab goes HUD -> bubble -> panel. */}
      <StationPanel panels={panels} />
    </div>
  );
}
