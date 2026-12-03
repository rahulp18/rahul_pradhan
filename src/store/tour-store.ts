"use client";

import { create } from "zustand";
import {
  STATION_ORDER,
  stepStation,
  type StationAvailability,
  type StationId,
} from "./tour-logic";

export { STATION_ORDER };
export type { StationId };

export type TourStatus = "loading" | "ready" | "touring";
/** Typed placeholder only: Phase 9 owns the guide state machine. */
export type GuideState = "idle" | "greeting" | "walking" | "talking";

export type TourState = {
  /** null = overview / home pose. */
  currentStation: StationId | null;
  status: TourStatus;
  guideState: GuideState;
  isTransitioning: boolean;
  /** Which stations have data; unavailable ones are dimmed and skipped. */
  available: StationAvailability;
};

export type TourActions = {
  setReady: () => void;
  setAvailable: (available: StationAvailability) => void;
  goToStation: (id: StationId) => void;
  goToOverview: () => void;
  next: () => void;
  prev: () => void;
  setTransitioning: (value: boolean) => void;
  setGuideState: (value: GuideState) => void;
  /** Back to the initial loading state (called when the tour unmounts: the store is a module singleton). */
  reset: () => void;
};

const ALL_AVAILABLE: StationAvailability = {
  about: true,
  experience: true,
  education: true,
  projects: true,
  skills: true,
  contact: true,
};

/** Usable outside React: `useTourStore.getState()` / `.subscribe(...)`. */
export const useTourStore = create<TourState & TourActions>()((set, get) => ({
  currentStation: null,
  status: "loading",
  guideState: "idle",
  isTransitioning: false,
  available: ALL_AVAILABLE,

  setReady: () =>
    set((s) =>
      s.status === "loading" ? { status: s.currentStation ? "touring" : "ready" } : s,
    ),
  setAvailable: (available) => set({ available }),
  goToStation: (id) => {
    const s = get();
    if (s.status === "loading" || !s.available[id] || s.currentStation === id) return;
    set({ currentStation: id, status: "touring" });
  },
  goToOverview: () => {
    const s = get();
    if (s.status === "loading" || s.currentStation === null) return;
    set({ currentStation: null, status: "ready" });
  },
  next: () => {
    const s = get();
    const target = stepStation(s.currentStation, 1, s.available);
    if (target) s.goToStation(target);
  },
  prev: () => {
    const s = get();
    const target = stepStation(s.currentStation, -1, s.available);
    // At the first available station (or already at the overview) prev returns to the overview.
    if (target && target !== s.currentStation) s.goToStation(target);
    else s.goToOverview();
  },
  setTransitioning: (isTransitioning) => set({ isTransitioning }),
  setGuideState: (guideState) => set({ guideState }),
  reset: () =>
    set({ currentStation: null, status: "loading", isTransitioning: false, guideState: "idle" }),
}));

type Store = TourState & TourActions;
export const selectCurrentStation = (s: Store) => s.currentStation;
export const selectStatus = (s: Store) => s.status;
export const selectIsTransitioning = (s: Store) => s.isTransitioning;
export const selectAvailable = (s: Store) => s.available;
export const selectGuideState = (s: Store) => s.guideState;
