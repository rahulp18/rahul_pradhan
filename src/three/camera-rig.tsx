"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera } from "three";
import gsap from "gsap";
import { useTourStore } from "@/store/tour-store";
import type { StationId } from "@/store/tour-logic";
import { ALCOVE_INNER, CEILING_HEIGHT, GLASS_RADIUS, galleryHalfAngle } from "./mansion/layout";
import { robotPose } from "./robot/robot-pose";
import { getCameraPose, HOME_CAMERA } from "./stations";

type Proxy = { px: number; py: number; pz: number; tx: number; ty: number; tz: number };

/**
 * Third-person rig: metres behind the robot, and how high.
 *
 * The station pose now ends 3.3 m from the guide, but holding that the whole way would make a long
 * arc walk feel cramped, so the trail sits a little wider and the settle closes the last metre.
 */
const FOLLOW_BACK = 4.6;
const FOLLOW_HEIGHT = 2.55;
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

/**
 * `fov` in three is the VERTICAL field of view, so how much of a room a viewport actually shows
 * depends on its aspect ratio. Fixed at 45, a 9:19.5 phone held upright sees a 10.8 degree
 * horizontal half-angle against 36.4 on a 16:9 desktop: a telephoto crop that hides the room on
 * either side of the guide.
 *
 * So the vertical fov is widened on narrow viewports to hold the horizontal coverage of the 16:9
 * reference, clamped at both ends — below MIN it is pointlessly tight, above MAX the edge
 * distortion reads as a fisheye. A 9:19.5 phone lands at 70 degrees, which restores the
 * horizontal half-angle to 17.9 and shows the whole alcove across the frame.
 */
const BASE_FOV = 45;
const REFERENCE_ASPECT = 16 / 9;
const MIN_FOV = 40;
const MAX_FOV = 70;
const REFERENCE_TAN_H = Math.tan(MathUtils.degToRad(BASE_FOV / 2)) * REFERENCE_ASPECT;

function fovForAspect(aspect: number): number {
  const fov = 2 * MathUtils.radToDeg(Math.atan(REFERENCE_TAN_H / Math.max(aspect, 0.2)));
  return MathUtils.clamp(fov, MIN_FOV, MAX_FOV);
}

/**
 * Building envelope, applied to the final position every frame whatever produced the pose
 * (station, tween or follow). `MAX_FOLLOW_RADIUS` above only guards the follow rig; this also
 * guards the tweens, and adds the floor and ceiling that the radial clamp never covered.
 *
 * The limit is angle-aware because the plan is not a circle: across the gallery the first wall is
 * the alcove threshold, while the open entrance side runs out to the glass.
 */
const GALLERY_HALF = galleryHalfAngle();
const MAX_RADIUS_GALLERY = ALCOVE_INNER - 0.4;
const MAX_RADIUS_FOYER = GLASS_RADIUS - 0.6;
const MIN_CAMERA_Y = 0.9;
const MAX_CAMERA_Y = CEILING_HEIGHT - 0.5;

/**
 * The station panel docks to the right of the scene from 1024 px and becomes a bottom sheet below
 * it (see `station-panel.tsx`). The shot is biased to screen-right only while the panel is beside
 * it; on a narrow viewport that bias would just push the room off the edge of the frame.
 */
const PANEL_DOCKS_RIGHT = "(min-width: 1024px)";

function panelDocksRight(): boolean {
  return typeof window !== "undefined" && window.matchMedia(PANEL_DOCKS_RIGHT).matches;
}

function sideBias(): number {
  return panelDocksRight() ? 1 : 0;
}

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
  /** Last aspect the projection was built for, so the fov is recomputed only on a real resize. */
  const aspect = useRef(0);

  useEffect(() => {
    const p = proxy.current;

    const tweenTo = (id: StationId | null, seconds: number, instant: boolean) => {
      const pose = getCameraPose(id, sideBias());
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

    // Crossing the panel breakpoint (rotating a phone, resizing a window) re-frames the shot that
    // is already parked at a station. Following rigs re-read the bias every frame, so skip those.
    const dock = window.matchMedia(PANEL_DOCKS_RIGHT);
    const onDockChange = () => {
      if (following.current) return;
      tweenTo(useTourStore.getState().currentStation, 0.4, false);
    };
    dock.addEventListener("change", onDockChange);

    return () => {
      dock.removeEventListener("change", onDockChange);
      unsubscribe();
      tween.current?.kill();
      tween.current = null;
      following.current = false;
      useTourStore.getState().setTransitioning(false);
    };
  }, []);

  useFrame(({ camera, size }, delta) => {
    const p = proxy.current;

    // Hold the horizontal coverage steady across viewports; only on a real resize.
    if (camera instanceof PerspectiveCamera) {
      const next = size.width / Math.max(1, size.height);
      if (Math.abs(next - aspect.current) > 1e-3) {
        aspect.current = next;
        camera.fov = fovForAspect(next);
        camera.updateProjectionMatrix();
      }
    }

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
      // Same screen-right bias as the station poses, and dropped for the same reason on a narrow
      // viewport, so the walk and the arrival frame the guide identically.
      const look = FOLLOW_LOOK_SIDE * sideBias();
      const targetTx = x + fx * FOLLOW_LOOK_AHEAD + rx * look;
      const targetTz = z + fz * FOLLOW_LOOK_AHEAD + rz * look;

      p.px = MathUtils.damp(p.px, targetPx, FOLLOW_LAMBDA_POS, dt);
      p.py = MathUtils.damp(p.py, FOLLOW_HEIGHT, FOLLOW_LAMBDA_POS, dt);
      p.pz = MathUtils.damp(p.pz, targetPz, FOLLOW_LAMBDA_POS, dt);
      p.tx = MathUtils.damp(p.tx, targetTx, FOLLOW_LAMBDA_LOOK, dt);
      p.ty = MathUtils.damp(p.ty, FOLLOW_LOOK_HEIGHT, FOLLOW_LAMBDA_LOOK, dt);
      p.tz = MathUtils.damp(p.tz, targetTz, FOLLOW_LAMBDA_LOOK, dt);
    }

    // Final guard: no pose, tween or follow frame may leave the building.
    let cx = p.px;
    let cz = p.pz;
    const r = Math.hypot(cx, cz);
    // Same angle convention as `mansion/layout.ts`: 0 is straight behind the atrium (-z).
    const maxR = Math.abs(Math.atan2(cx, -cz)) <= GALLERY_HALF ? MAX_RADIUS_GALLERY : MAX_RADIUS_FOYER;
    if (r > maxR) {
      const k = maxR / r;
      cx *= k;
      cz *= k;
    }

    camera.position.set(cx, MathUtils.clamp(p.py, MIN_CAMERA_Y, MAX_CAMERA_Y), cz);
    camera.lookAt(p.tx, p.ty, p.tz);
  });

  return null;
}
