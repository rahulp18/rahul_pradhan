"use client";

import { useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Mode, Phase, ThemePreference } from "./phases";
import {
  getServerSnapshot,
  getSnapshot,
  refresh,
  setPreference,
  subscribe,
} from "./store";

const RECHECK_MS = 5 * 60 * 1000;

/** Keeps the theme in sync with the clock; renders nothing clock-dependent itself. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    refresh();
    // Enable transitions only after the first correct paint.
    const frame = requestAnimationFrame(() =>
      document.documentElement.classList.add("theme-ready"),
    );
    const interval = window.setInterval(refresh, RECHECK_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return children;
}

export type PortfolioTheme = {
  preference: ThemePreference;
  phase: Phase;
  mode: Mode;
  setPreference: (pref: ThemePreference) => void;
};

/** Named `usePortfolioTheme` because `next-themes` is still installed. */
export function usePortfolioTheme(): PortfolioTheme {
  const { preference, phase, mode } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  return { preference, phase, mode, setPreference };
}

/** True once hydrated on the client (false for SSR + the hydration render). */
const noopSubscribe = () => () => {};
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
