"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { useTourStore } from "@/store/tour-store";
import { CLIP_NATIVE_SPEED, TIMESCALE_MAX, TIMESCALE_MIN } from "./model";
import {
  cumulativeDistances,
  distanceAt,
  endFacing,
  endPoint,
  getHomeFacing,
  samplePath,
  shortestAngle,
  speedFactorAt,
  type Point,
  type WalkPlan,
} from "./path";
import { robotPose } from "./robot-pose";
import { placeOnGround, setVisible } from "./three-ops";
import type { AnimationApi } from "./use-robot-animation";

type Phase = "idle" | "turn" | "walk" | "teleport";

const LOOKAHEAD = 0.6;
const TELEPORT_HIDDEN_SECONDS = 0.15;

/**
 * Owns the robot's ground transform in refs (no React state per frame) and executes the store's `walk` plan:
 * turn in place if needed, then follow the path on a trapezoid velocity profile, then settle facing the visitor
 * and dispatch ARRIVED once. Reduced motion: no walking, a short hide, then place + ARRIVED.
 */
export function useRobotMover(root: RefObject<Group | null>, anim: AnimationApi): void {
  const state = useRef({
    phase: "idle" as Phase,
    planId: 0,
    plan: null as WalkPlan | null,
    cumulative: [] as number[],
    t: 0,
    pos: { x: 0, z: 0 } as Point,
    ahead: { x: 0, z: 0 } as Point,
    yaw: 0,
    facing: getHomeFacing(),
    startedWalkClip: false,
    startedIdle: false,
    reduced: false,
  });

  useEffect(() => {
    const s = state.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Start where the pose singleton says (Strict Mode remounts keep the robot in place).
    s.pos.x = robotPose.x;
    s.pos.z = robotPose.z;
    s.yaw = robotPose.yaw || s.facing;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      s.reduced = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useFrame((_, rawDt) => {
    const g = root.current;
    if (!g) return;
    const s = state.current;
    const dt = Math.min(rawDt, 0.1);
    const store = useTourStore.getState();

    const walk = store.walk;
    if (walk && walk.id !== s.planId) {
      s.planId = walk.id;
      s.plan = walk;
      s.cumulative = cumulativeDistances(walk.points);
      s.t = 0;
      s.startedWalkClip = false;
      s.startedIdle = false;
      s.phase = s.reduced ? "teleport" : walk.turnInPlace ? "turn" : "walk";
      if (s.phase === "teleport") setVisible(g, false);
    }

    // The plan is only valid while the machine is walking (RESET or a lost retarget aborts it).
    if (s.plan && store.guide.mode !== "walking" && s.phase !== "idle") {
      s.phase = "idle";
      s.plan = null;
      setVisible(g, true);
    }

    const plan = s.plan;
    if (plan && s.phase !== "idle") {
      if (s.phase === "teleport") {
        s.t += dt;
        if (s.t >= TELEPORT_HIDDEN_SECONDS) finish(s, plan, g, store.dispatchGuide);
      } else if (s.phase === "turn") {
        s.t += dt;
        const a = plan.points[0]!;
        const b = plan.points[1] ?? a;
        const heading = Math.atan2(b[0] - a[0], b[2] - a[2]);
        s.yaw += shortestAngle(s.yaw, heading) * (1 - Math.exp(-14 * dt));
        if (!s.startedWalkClip) {
          s.startedWalkClip = true;
          anim.play("walk", { timeScale: 0.5 });
        }
        if (s.t >= plan.turnSeconds) {
          s.phase = "walk";
          s.t = 0;
          s.startedWalkClip = false;
        }
      } else {
        s.t += dt;
        const length = plan.length;
        const dist = distanceAt(length, plan.peakSpeed, plan.walkSeconds, plan.rampSeconds, s.t);
        samplePath(plan.points, s.cumulative, dist, s.pos);
        samplePath(plan.points, s.cumulative, dist + LOOKAHEAD, s.ahead);
        const dx = s.ahead.x - s.pos.x;
        const dz = s.ahead.z - s.pos.z;
        if (dx * dx + dz * dz > 1e-6) {
          s.yaw += shortestAngle(s.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-10 * dt));
        }
        const native = plan.clip === "run" ? CLIP_NATIVE_SPEED.run : CLIP_NATIVE_SPEED.walk;
        const factor = Math.max(0.35, speedFactorAt(plan.walkSeconds, plan.rampSeconds, s.t));
        const timeScale = MathUtils.clamp((plan.peakSpeed * factor) / native, TIMESCALE_MIN, TIMESCALE_MAX);
        if (!s.startedWalkClip) {
          s.startedWalkClip = true;
          anim.play(plan.clip, { timeScale });
        } else {
          anim.setTimeScale(timeScale);
        }
        if (!s.startedIdle && plan.walkSeconds - s.t < 0.25) {
          s.startedIdle = true;
          anim.play("idle");
        }
        if (s.t >= plan.walkSeconds) finish(s, plan, g, store.dispatchGuide);
      }
    } else {
      // Standing: ease toward the facing of this location.
      s.yaw += shortestAngle(s.yaw, s.facing) * (1 - Math.exp(-8 * dt));
    }

    placeOnGround(g, s.pos.x, s.pos.z, s.yaw);
    robotPose.x = s.pos.x;
    robotPose.z = s.pos.z;
    robotPose.yaw = s.yaw;
  });
}

function finish(
  s: { phase: Phase; plan: WalkPlan | null; pos: Point; yaw: number; facing: number },
  plan: WalkPlan,
  g: Group,
  dispatch: (e: { type: "ARRIVED" }) => void,
): void {
  const end = endPoint(plan.to);
  s.pos.x = end[0];
  s.pos.z = end[2];
  s.facing = endFacing(plan.to);
  s.phase = "idle";
  s.plan = null;
  setVisible(g, true);
  dispatch({ type: "ARRIVED" });
}
