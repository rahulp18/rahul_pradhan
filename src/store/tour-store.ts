"use client";

import { create } from "zustand";
import {
  initialGuideState,
  transition,
  type GuideEvent,
  type GuideLocation,
  type GuideState,
} from "@/three/robot/guide-machine";
import { cameraDurationFor, planWalk, type WalkPlan } from "@/three/robot/path";
import { resetRobotPose, robotPose } from "@/three/robot/robot-pose";
import {
  STATION_ORDER,
  stepStation,
  type StationAvailability,
  type StationId,
} from "./tour-logic";

export { STATION_ORDER };
export type { StationId };
export type { GuideMode, GuideState } from "@/three/robot/guide-machine";

export type TourStatus = "loading" | "ready" | "touring";

/** Cleaned (trimmed, non-empty) guide lines per station, plain text only. */
export type GuideScript = Record<StationId, { title: string; lines: string[] }>;

export type TourState = {
  /** null = overview / home pose. */
  currentStation: StationId | null;
  status: TourStatus;
  /** Pure state machine (src/three/robot/guide-machine.ts); the robot components render it. */
  guide: GuideState;
  /** Walk planned for the current GO_TO; the mover executes it (keyed by `walk.id`). */
  walk: WalkPlan | null;
  isTransitioning: boolean;
  /** Seconds the camera takes for the current move (matches the robot's walk). */
  transitionDuration: number;
  /** Which stations have data; unavailable ones are dimmed and skipped. */
  available: StationAvailability;
  script: GuideScript;
  /** The scene rendered its first frames / the robot (or its fallback) finished loading. */
  sceneRendered: boolean;
  robotReady: boolean;
  /** True while the speech bubble's typewriter is still revealing a line. */
  speechTyping: boolean;
  /** Last station the robot arrived at (drives the "Continue: ..." chip). */
  lastVisited: StationId | null;
  panelCollapsed: boolean;
  /** Set by a chip click; the panel consumes it (moves focus to its heading) when it opens. */
  focusPanelOnOpen: boolean;
};

export type TourActions = {
  /** Scene has rendered; the tour becomes ready once the robot is ready too. */
  setReady: () => void;
  setRobotReady: () => void;
  setAvailable: (available: StationAvailability) => void;
  setGuideScript: (guide: { station: StationId; title: string; lines: string[] }[]) => void;
  goToStation: (id: StationId, opts?: { focusPanel?: boolean }) => void;
  askGuide: () => void;
  dismissQuestion: () => void;
  setPanelCollapsed: (value: boolean) => void;
  clearFocusPanel: () => void;
  goToOverview: () => void;
  next: () => void;
  prev: () => void;
  setTransitioning: (value: boolean) => void;
  dispatchGuide: (event: GuideEvent) => void;
  setSpeechTyping: (value: boolean) => void;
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

const EMPTY_SCRIPT: GuideScript = {
  about: { title: "About", lines: [] },
  experience: { title: "Experience", lines: [] },
  education: { title: "Education", lines: [] },
  projects: { title: "Projects", lines: [] },
  skills: { title: "Skills", lines: [] },
  contact: { title: "Contact", lines: [] },
};

const DEFAULT_CAMERA_SECONDS = 1.4;

type Store = TourState & TourActions;

export const useTourStore = create<Store>()((set, get) => {
  const ctx = {
    linesFor: (station: StationId) => get().script[station].lines.length,
  };

  /** Ready = scene rendered AND robot ready; also fires the machine's READY (the greeting). */
  const tryReady = () => {
    const s = get();
    if (s.status !== "loading" || !s.sceneRendered || !s.robotReady) return;
    set({
      status: s.currentStation ? "touring" : "ready",
      guide: transition(s.guide, { type: "READY" }, ctx),
    });
  };

  /** Moves the tour (and the robot) to a station, or to the overview (`null`). */
  const navigate = (station: StationId | null) => {
    const s = get();
    const target: GuideLocation = station ?? "home";
    const guide = transition(s.guide, { type: "GO_TO", target }, ctx);
    let walk = s.walk;
    let transitionDuration = DEFAULT_CAMERA_SECONDS;
    if (guide !== s.guide && guide.mode === "walking") {
      walk = planWalk([robotPose.x, 0, robotPose.z], robotPose.yaw, target);
      transitionDuration = cameraDurationFor(walk);
    }
    set({
      currentStation: station,
      status: station ? "touring" : "ready",
      guide,
      walk,
      transitionDuration,
    });
  };

  return {
    currentStation: null,
    status: "loading",
    guide: initialGuideState,
    walk: null,
    isTransitioning: false,
    transitionDuration: DEFAULT_CAMERA_SECONDS,
    available: ALL_AVAILABLE,
    script: EMPTY_SCRIPT,
    sceneRendered: false,
    robotReady: false,
    speechTyping: false,
    lastVisited: null,
    panelCollapsed: false,
    focusPanelOnOpen: false,

    setReady: () => {
      set({ sceneRendered: true });
      tryReady();
    },
    setRobotReady: () => {
      set({ robotReady: true });
      tryReady();
    },
    setAvailable: (available) => set({ available }),
    setGuideScript: (guide) => {
      const script: GuideScript = {
        about: { ...EMPTY_SCRIPT.about },
        experience: { ...EMPTY_SCRIPT.experience },
        education: { ...EMPTY_SCRIPT.education },
        projects: { ...EMPTY_SCRIPT.projects },
        skills: { ...EMPTY_SCRIPT.skills },
        contact: { ...EMPTY_SCRIPT.contact },
      };
      for (const g of guide) {
        script[g.station] = {
          title: g.title.trim() || script[g.station].title,
          lines: g.lines.map((l) => l.trim()).filter((l) => l.length > 0),
        };
      }
      set({ script });
    },
    goToStation: (id, opts) => {
      const s = get();
      if (s.status === "loading" || !s.available[id] || s.currentStation === id) return;
      navigate(id);
      set({ panelCollapsed: false, focusPanelOnOpen: opts?.focusPanel === true });
    },
    askGuide: () => {
      if (get().status === "loading") return;
      get().dispatchGuide({ type: "ASK" });
    },
    dismissQuestion: () => get().dispatchGuide({ type: "DISMISS" }),
    setPanelCollapsed: (panelCollapsed) => set({ panelCollapsed }),
    clearFocusPanel: () => {
      if (get().focusPanelOnOpen) set({ focusPanelOnOpen: false });
    },
    goToOverview: () => {
      const s = get();
      if (s.status === "loading" || s.currentStation === null) return;
      navigate(null);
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
    dispatchGuide: (event) => {
      const s = get();
      const guide = transition(s.guide, event, ctx);
      if (guide === s.guide) return;
      // Arriving at a station (walking -> arriving) records it for the "Continue" chip.
      if (event.type === "ARRIVED" && guide.location !== "home") set({ guide, lastVisited: guide.location });
      else set({ guide });
    },
    setSpeechTyping: (speechTyping) => {
      if (get().speechTyping !== speechTyping) set({ speechTyping });
    },
    reset: () => {
      resetRobotPose();
      set({
        currentStation: null,
        status: "loading",
        guide: initialGuideState,
        walk: null,
        isTransitioning: false,
        transitionDuration: DEFAULT_CAMERA_SECONDS,
        sceneRendered: false,
        robotReady: false,
        speechTyping: false,
        lastVisited: null,
        panelCollapsed: false,
        focusPanelOnOpen: false,
      });
    },
  };
});

export const selectCurrentStation = (s: Store) => s.currentStation;
export const selectStatus = (s: Store) => s.status;
export const selectIsTransitioning = (s: Store) => s.isTransitioning;
export const selectAvailable = (s: Store) => s.available;
export const selectGuideMode = (s: Store) => s.guide.mode;
export const selectGuideLocation = (s: Store) => s.guide.location;
export const selectGuideLine = (s: Store) => s.guide.lineIndex;
export const selectScript = (s: Store) => s.script;
export const selectSpeechTyping = (s: Store) => s.speechTyping;
export const selectLastVisited = (s: Store) => s.lastVisited;
export const selectPanelCollapsed = (s: Store) => s.panelCollapsed;
/** The station whose panel may show: camera and robot have both arrived. */
export const selectPanelStation = (s: Store): StationId | null =>
  s.currentStation !== null && !s.isTransitioning && s.guide.location === s.currentStation
    ? s.currentStation
    : null;
