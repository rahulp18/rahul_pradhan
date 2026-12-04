"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import gsap from "gsap";
import { useTourStore } from "@/store/tour-store";
import type { StationId } from "@/store/tour-logic";
import { ALCOVE_INNER } from "./mansion/layout";
import { robotPose } from "./robot/robot-pose";
import { getCameraPose, HOME_CAMERA } from "./stations";

type Proxy = { px: number; py: number; pz: number; tx: number; ty: number; tz: number };

/** Third-person rig: metres behind the robot, and how high. */
const FOLLOW_BACK = 5.6;
const FOLLOW_HEIGHT = 2.9;
/**
 * The look-at point is pushed ahead of the robot and toward screen-right, which frames the robot
 * left of centre. Same trick as the station poses in `stations.ts`, and for the same reason: the
 * right of the frame belongs to the station panel.
 */
const FOLLOW_LOOK_AHEAD = 2.4;
const FOLLOW_LOOK_SIDE = 2.2;
const FOLLOW_LOOK_HEIGHT = 1.45;
/** Position and target damping while following (higher = stiffer). */
const FOLLOW_LAMBDA_POS = 3.4;
const FOLLOW_LAMBDA_LOOK = 5;
/** How long the camera takes to settle from "behind the robot" into the station's framing pose. */
const SETTLE_SECONDS = 0.9;
/**
 * Keep the trailing camera inside the ring corridor. Walking *inward* (a station back to the
 * atrium) puts the ideal follow point behind the robot and therefore further out — far enough to
 * end up inside an alcove and clipping its back wall. Pulling it back along the radius keeps the
 * shot clean without the cost of a collision test.
 */
const MAX_FOLLOW_RADIUS = ALCOVE_INNER - 0.5;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Drives the camera from a proxy pose that is applied in `useFrame` (never tween `camera.rotation`).
 *
 * Two behaviours share the one proxy, so switching between them can never jump:
 *  - **Following** while the robot walks: the camera trails it in third person, damped per frame.
 *  - **Tweening** otherwise: GSAP moves the proxy into the station's framing pose. Interruptible —
 *    a new target kills the running tween and starts from wherever the proxy currently is.
 *
 * `isTransitioning` stays true for the whole move (walk *and* settle), because the station panel
 * waits on it: the panel must not slide in while the camera is still travelling.
 */
export function CameraRig() {
  const proxy = useRef<Proxy>({
    px: HOME_CAMERA.position[0],
    py: HOME_CAMERA.position[1],
    pz: HOME_CAMERA.position[2],
    tx: HOME_CAMERA.lookAt[0],
    ty: HOME_CAMERA.lookAt[1],
    tz: HOME_CAMERA.lookAt[2],
  });
  const tween = useRef<gsap.core.Tween | null>(null);
  /** True while the robot is walking and the camera is trailing it. */
  const following = useRef(false);

  useEffect(() => {
    const p = proxy.current;

    const tweenTo = (id: StationId | null, seconds: number, instant: boolean) => {
      const pose = getCameraPose(id);
      tween.current?.kill();
      following.current = false;
      const target = {
        px: pose.position[0],
        py: pose.position[1],
        pz: pose.position[2],
        tx: pose.lookAt[0],
        ty: pose.lookAt[1],
        tz: pose.lookAt[2],
      };
      if (instant || prefersReducedMotion()) {
        Object.assign(p, target);
        useTourStore.getState().setTransitioning(false);
        return;
      }
      useTourStore.getState().setTransitioning(true);
      tween.current = gsap.to(p, {
        ...target,
        duration: seconds,
        ease: "power2.inOut",
        overwrite: true,
        onComplete: () => useTourStore.getState().setTransitioning(false),
      });
    };

    // Align with whatever the store already says (Strict Mode remount, hot reload).
    tweenTo(useTourStore.getState().currentStation, 0, true);

    const unsubscribe = useTourStore.subscribe((state, prev) => {
      const wasWalking = prev.guide.mode === "walking";
      const isWalking = state.guide.mode === "walking";

      if (isWalking && !wasWalking) {
        // Hand the camera to the follow rig for the length of the walk.
        if (prefersReducedMotion()) return;
        tween.current?.kill();
        following.current = true;
        useTourStore.getState().setTransitioning(true);
        return;
      }

      if (wasWalking && !isWalking) {
        // Arrived: settle out of third person into the station's framing pose.
        tweenTo(state.currentStation, SETTLE_SECONDS, false);
        return;
      }

      // Any move that is not a walk (deep link, reduced motion, overview without a walk).
      if (state.currentStation !== prev.currentStation && !isWalking) {
        tweenTo(state.currentStation, state.transitionDuration, false);
      }
    });

    return () => {
      unsubscribe();
      tween.current?.kill();
      tween.current = null;
      following.current = false;
      useTourStore.getState().setTransitioning(false);
    };
  }, []);

  useFrame(({ camera }, delta) => {
    const p = proxy.current;

    if (following.current) {
      const dt = Math.min(delta, 0.1);
      const { x, z, yaw } = robotPose;
      // Robot forward, and the screen-right perpendicular (same convention as `stations.ts`).
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const rx = fz;
      const rz = -fx;

      let targetPx = x - fx * FOLLOW_BACK;
      let targetPz = z - fz * FOLLOW_BACK;
      // Clamp to the corridor so the camera never backs into a room.
      const radius = Math.hypot(targetPx, targetPz);
      if (radius > MAX_FOLLOW_RADIUS) {
        const k = MAX_FOLLOW_RADIUS / radius;
        targetPx *= k;
        targetPz *= k;
      }
      const targetTx = x + fx * FOLLOW_LOOK_AHEAD + rx * FOLLOW_LOOK_SIDE;
      const targetTz = z + fz * FOLLOW_LOOK_AHEAD + rz * FOLLOW_LOOK_SIDE;

      p.px = MathUtils.damp(p.px, targetPx, FOLLOW_LAMBDA_POS, dt);
      p.py = MathUtils.damp(p.py, FOLLOW_HEIGHT, FOLLOW_LAMBDA_POS, dt);
      p.pz = MathUtils.damp(p.pz, targetPz, FOLLOW_LAMBDA_POS, dt);
      p.tx = MathUtils.damp(p.tx, targetTx, FOLLOW_LAMBDA_LOOK, dt);
      p.ty = MathUtils.damp(p.ty, FOLLOW_LOOK_HEIGHT, FOLLOW_LAMBDA_LOOK, dt);
      p.tz = MathUtils.damp(p.tz, targetTz, FOLLOW_LAMBDA_LOOK, dt);
    }

    camera.position.set(p.px, p.py, p.pz);
    camera.lookAt(p.tx, p.ty, p.tz);
  });

  return null;
}
