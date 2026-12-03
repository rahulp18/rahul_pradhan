"use client";

import { useEffect, type RefObject } from "react";
import type { Group, Object3D } from "three";
import { useTourStore } from "@/store/tour-store";
import { useSpeechAnchor } from "./speech-anchor";
import { useGuideBrain } from "./use-guide-brain";
import { useHeadLook } from "./use-head-look";
import { useRobotMover } from "./use-robot-mover";
import type { AnimationApi } from "./use-robot-animation";

/**
 * Everything that makes a body a guide. Hook order = frame order: call it AFTER the animation hook so
 * the head look runs after the mixer wrote the pose.
 */
export function useGuideRig(
  root: RefObject<Group | null>,
  anim: AnimationApi,
  head: Object3D | null,
  bubbleHeight: number,
  /** The head bone is not animated (fallback guide). */
  restoreHeadBase = false,
): void {
  useRobotMover(root, anim);
  useHeadLook(root, head, restoreHeadBase);
  useSpeechAnchor(head, bubbleHeight);
  useGuideBrain(anim);

  // The scene may report ready only once the robot (or its fallback) exists.
  useEffect(() => {
    useTourStore.getState().setRobotReady();
  }, []);
}
