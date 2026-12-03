"use client";

import { useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { useAnimations } from "@react-three/drei";
import type { AnimationAction, AnimationClip, Group } from "three";
import type { LogicalClip } from "./model";
import { setActionTimeScale, startAction } from "./three-ops";

export type PlayOptions = {
  /** Default true. One-shots use LoopOnce + clampWhenFinished and report through `onFinished`. */
  loop?: boolean;
  fade?: number;
  timeScale?: number;
  /** Re-trigger the same one-shot clip. */
  restart?: boolean;
};

export type AnimationApi = {
  /** Crossfades to the clip. Playing the same looping clip again is a no-op. Returns false if the clip is absent. */
  play: (clip: LogicalClip, options?: PlayOptions) => boolean;
  /** Real gesture clip (not a fallback to idle). */
  canGesture: (clip: LogicalClip) => boolean;
  setTimeScale: (value: number) => void;
  /** Subscribe to one-shot completion. Returns an unsubscribe function. */
  onFinished: (listener: (clip: LogicalClip) => void) => () => void;
};

const DEFAULT_FADE: Record<LogicalClip, number> = {
  idle: 0.35,
  talk: 0.35,
  walk: 0.15,
  run: 0.15,
  wave: 0.25,
  point: 0.25,
  fidget: 0.25,
};

/** Clip crossfading on top of drei's `useAnimations`. Call `play` only on state changes, never per frame. */
export function useRobotAnimation(
  animations: AnimationClip[],
  group: RefObject<Group | null>,
  clips: Record<LogicalClip, string | null>,
): AnimationApi {
  const { actions, mixer } = useAnimations(animations, group);
  const current = useRef<{ clip: LogicalClip; action: AnimationAction } | null>(null);
  const listeners = useRef(new Set<(clip: LogicalClip) => void>());

  useEffect(() => {
    const onFinished = (e: { action: AnimationAction }) => {
      const cur = current.current;
      if (cur && cur.action === e.action) listeners.current.forEach((l) => l(cur.clip));
    };
    mixer.addEventListener("finished", onFinished as never);
    return () => mixer.removeEventListener("finished", onFinished as never);
  }, [mixer]);

  const play = useCallback(
    (clip: LogicalClip, options: PlayOptions = {}): boolean => {
      const name = clips[clip];
      const next = name ? actions[name] : null;
      if (!next) return false;
      const { loop = true, fade = DEFAULT_FADE[clip], timeScale = 1, restart = false } = options;
      const cur = current.current;
      if (cur && cur.action === next && loop && !restart) {
        setActionTimeScale(next, timeScale);
        current.current = { clip, action: next };
        return true;
      }
      startAction(next, cur ? cur.action : null, { loop, fade, timeScale });
      current.current = { clip, action: next };
      return true;
    },
    [actions, clips],
  );

  const canGesture = useCallback(
    (clip: LogicalClip) => Boolean(clips[clip] && clips[clip] !== clips.idle),
    [clips],
  );

  const setTimeScale = useCallback((value: number) => {
    const cur = current.current;
    if (cur) setActionTimeScale(cur.action, value);
  }, []);

  const onFinished = useCallback((listener: (clip: LogicalClip) => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  return useMemo(() => ({ play, canGesture, setTimeScale, onFinished }), [play, canGesture, setTimeScale, onFinished]);
}

/** Animation API for the primitive fallback guide: no clips, gestures are timed by the brain. */
export const NULL_ANIMATION: AnimationApi = {
  play: () => false,
  canGesture: () => false,
  setTimeScale: () => {},
  onFinished: () => () => {},
};
