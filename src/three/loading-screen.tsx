"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@react-three/drei";
import { selectStatus, useTourStore } from "@/store/tour-store";

const MIN_VISIBLE_MS = 400;
const FADE_MS = 500;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Full-screen overlay with real progress (drei `useProgress`, rendered OUTSIDE the Canvas).
 * Shows for at least ~400ms (skipped under reduced motion), then fades out once the scene reports ready.
 */
export function LoadingScreen({ name }: { name: string }) {
  const { progress, active } = useProgress();
  const status = useTourStore(selectStatus);
  const [minElapsed, setMinElapsed] = useState(false);
  const [faded, setFaded] = useState(false);

  // Timers only: state is set from timeout callbacks, never synchronously in an effect body.
  useEffect(() => {
    const t = window.setTimeout(() => setMinElapsed(true), reducedMotion() ? 0 : MIN_VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, []);

  const done = status !== "loading" && minElapsed && !active;

  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setFaded(true), reducedMotion() ? 0 : FADE_MS);
    return () => window.clearTimeout(t);
  }, [done]);

  const stage = !done ? "shown" : faded ? "gone" : "fading";
  if (stage === "gone") return null;

  // With no heavy assets yet, useProgress reports 0 items; show 100% once ready.
  const pct = done ? 100 : Math.round(progress);
  const announce = Math.floor(pct / 25) * 25;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-30 grid place-items-center bg-phase-bg transition-opacity duration-500 motion-reduce:transition-none ${
        stage === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-gradient-to-b from-phase-accent-soft to-transparent"
      />
      <div className="relative flex w-full max-w-xs flex-col items-center gap-6 px-6 text-center">
        <p className="text-xl font-semibold tracking-tight">{name}</p>
        <div className="w-full">
          <div className="h-1 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-phase-accent transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-3 text-sm tabular-nums text-muted-foreground" aria-hidden>
            {pct}%
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Preparing your tour…</p>
        <span className="sr-only">Preparing your tour. {announce}% loaded.</span>
      </div>
    </div>
  );
}
