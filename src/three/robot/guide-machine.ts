/**
 * Guide state machine (pure: no React, no three). The tour store feeds it events; components render its state.
 *
 *   idle ──READY(first)──► greeting ──GREET_DONE──► idle
 *   idle/talking/arriving/greeting ──GO_TO t──► walking ◄─┐ GO_TO t' (retarget, no stop)
 *   walking ──ARRIVED──► arriving (station) | idle (home)
 *   arriving ──GESTURE_DONE──► talking (station has lines) | idle (no lines)
 *   talking ──NEXT_LINE──► talking (lineIndex+1) | idle (past last line)
 *   talking ──SKIP / SPEECH_DONE──► idle
 *   any ──RESET──► initial
 *
 * Decisions:
 * - GO_TO the current `location` (when not walking) is a no-op, even at a station while idle.
 * - greeting + GO_TO only leaves the wave when the target differs from `location` (a "go home"
 *   during the first wave at home would otherwise be a zero-length walk).
 * - Every other (state, event) pair is ignored and returns the SAME object, so `===` detects "no change".
 */
import type { StationId } from "@/store/tour-logic";

export type GuideMode = "idle" | "greeting" | "walking" | "arriving" | "talking";
export type GuideLocation = "home" | StationId;

export type GuideState = {
  mode: GuideMode;
  location: GuideLocation;
  target: GuideLocation | null;
  lineIndex: number;
  hasGreeted: boolean;
};

export type GuideEvent =
  | { type: "READY" }
  | { type: "GREET_DONE" }
  | { type: "GO_TO"; target: GuideLocation }
  | { type: "ARRIVED" }
  | { type: "GESTURE_DONE" }
  | { type: "NEXT_LINE" }
  | { type: "SPEECH_DONE" }
  | { type: "SKIP" }
  | { type: "RESET" };

export type GuideContext = {
  /** Number of non-empty lines for a station. */
  linesFor: (station: StationId) => number;
};

export const initialGuideState: GuideState = {
  mode: "idle",
  location: "home",
  target: null,
  lineIndex: 0,
  hasGreeted: false,
};

function toIdle(s: GuideState): GuideState {
  return { ...s, mode: "idle", target: null, lineIndex: 0 };
}

export function transition(state: GuideState, event: GuideEvent, ctx: GuideContext): GuideState {
  switch (event.type) {
    case "RESET":
      return state === initialGuideState ? state : initialGuideState;

    case "READY":
      if (state.mode === "idle" && !state.hasGreeted) return { ...state, mode: "greeting", hasGreeted: true };
      return state;

    case "GREET_DONE":
      return state.mode === "greeting" ? toIdle(state) : state;

    case "GO_TO": {
      const t = event.target;
      if (state.mode === "walking") {
        return state.target === t ? state : { ...state, target: t, lineIndex: 0 };
      }
      if (
        state.mode === "idle" ||
        state.mode === "talking" ||
        state.mode === "arriving" ||
        state.mode === "greeting"
      ) {
        if (t === state.location) return state;
        return { ...state, mode: "walking", target: t, lineIndex: 0 };
      }
      return state;
    }

    case "ARRIVED": {
      if (state.mode !== "walking" || state.target === null) return state;
      const location = state.target;
      return {
        ...state,
        mode: location === "home" ? "idle" : "arriving",
        location,
        target: null,
        lineIndex: 0,
      };
    }

    case "GESTURE_DONE": {
      if (state.mode !== "arriving" || state.location === "home") return state;
      return ctx.linesFor(state.location) >= 1 ? { ...state, mode: "talking", lineIndex: 0 } : toIdle(state);
    }

    case "NEXT_LINE": {
      if (state.mode !== "talking" || state.location === "home") return state;
      const next = state.lineIndex + 1;
      return next < ctx.linesFor(state.location) ? { ...state, lineIndex: next } : toIdle(state);
    }

    case "SKIP":
    case "SPEECH_DONE":
      return state.mode === "talking" ? toIdle(state) : state;
  }
}
