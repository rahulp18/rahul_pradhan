"use client";

import { useEffect } from "react";
import { selectStatus, useTourStore } from "@/store/tour-store";
import { buildTourUrl, readStationParam } from "./tour-url";

/**
 * Deep links without `useSearchParams` (that would make `/` dynamic). Reads `window.location` once on mount,
 * opens the tour at the station when ready, then mirrors `currentStation` into the URL with `replaceState`
 * (no new history entries; `history.state` is passed through untouched so Next's router state survives).
 */
export function useTourUrl(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const parsed = readStationParam(window.location.search, useTourStore.getState().available);
    let pending = parsed.state === "valid" ? parsed.station : null;
    let cleanInvalid = parsed.state === "invalid";
    let mounted = true;

    const write = (station: ReturnType<typeof useTourStore.getState>["currentStation"]) => {
      const next = buildTourUrl(window.location.href, station);
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (next !== current) window.history.replaceState(window.history.state, "", next);
    };

    const onStatus = (status: ReturnType<typeof selectStatus>) => {
      if (!mounted || status === "loading") return;
      if (pending) {
        const id = pending;
        pending = null;
        useTourStore.getState().goToStation(id);
      } else if (cleanInvalid) {
        cleanInvalid = false;
        write(null);
      }
    };
    onStatus(useTourStore.getState().status);

    const unsubscribe = useTourStore.subscribe((state, prev) => {
      if (state.status !== prev.status) onStatus(state.status);
      // Don't touch the URL while loading (a pending deep link must survive) or after unmount/reset.
      if (state.currentStation !== prev.currentStation && state.status !== "loading" && !pending) {
        write(state.currentStation);
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [active]);
}
