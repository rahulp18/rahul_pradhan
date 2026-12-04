"use client";

import { useEffect } from "react";
import { useTourStore } from "@/store/tour-store";
import type { GuideMode } from "./guide-machine";
import type { AnimationApi } from "./use-robot-animation";

const GESTURE_FALLBACK_MS = 1400;
const FIRST_WAVE_DELAY_MS = 700;

/** Small deterministic generator so idle fidget timing is reproducible. */
function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * Turns guide-machine states into animation: wave (greeting), point (arriving), talk posture, idle fidgets.
 * Runs on state changes only (never per frame). Walking clips are owned by the mover.
 */
export function useGuideBrain(anim: AnimationApi): void {
  useEffect(() => {
    const dispatch = useTourStore.getState().dispatchGuide;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rng = makeRng(20261203);
    let timers: number[] = [];
    let mode: GuideMode | null = null;

    const clearTimers = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const later = (fn: () => void, ms: number) => {
      timers.push(window.setTimeout(fn, ms));
    };

    const scheduleFidget = () => {
      if (reduced || !anim.canGesture("fidget")) return;
      later(() => {
        const m = useTourStore.getState().guide.mode;
        if (m !== "idle" && m !== "asking") return;
        anim.play("fidget", { loop: false, restart: true });
        // The "finished" listener returns to idle; keep the chain going for the next fidget.
        scheduleFidget();
      }, 8000 + rng() * 6000);
    };

    const enter = (next: GuideMode) => {
      if (next === mode) return;
      mode = next;
      clearTimers();
      switch (next) {
        case "idle":
        case "asking":
          anim.play("idle");
          scheduleFidget();
          break;
        case "greeting":
          if (reduced) {
            dispatch({ type: "GREET_DONE" });
            break;
          }
          later(() => {
            if (useTourStore.getState().guide.mode !== "greeting") return;
            if (anim.canGesture("wave")) anim.play("wave", { loop: false, restart: true });
            else later(() => dispatch({ type: "GREET_DONE" }), GESTURE_FALLBACK_MS);
          }, FIRST_WAVE_DELAY_MS);
          break;
        case "arriving":
          if (reduced) {
            dispatch({ type: "GESTURE_DONE" });
            break;
          }
          if (anim.canGesture("point")) anim.play("point", { loop: false, restart: true });
          else later(() => dispatch({ type: "GESTURE_DONE" }), GESTURE_FALLBACK_MS);
          break;
        case "talking":
          anim.play("talk");
          break;
        case "walking":
          break;
        default: {
          const unreachable: never = next;
          return unreachable;
        }
      }
    };

    const offFinished = anim.onFinished((clip) => {
      const current = useTourStore.getState().guide.mode;
      if (clip === "wave" && current === "greeting") dispatch({ type: "GREET_DONE" });
      else if (clip === "point" && current === "arriving") dispatch({ type: "GESTURE_DONE" });
      else if (clip === "fidget" && (current === "idle" || current === "asking")) anim.play("idle");
    });

    enter(useTourStore.getState().guide.mode);
    const unsubscribe = useTourStore.subscribe((state, prev) => {
      if (state.guide.mode !== prev.guide.mode) enter(state.guide.mode);
    });

    return () => {
      unsubscribe();
      offFinished();
      clearTimers();
    };
  }, [anim]);
}
