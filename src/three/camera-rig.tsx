"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useTourStore } from "@/store/tour-store";
import { getCameraPose, HOME_CAMERA } from "./stations";
import type { StationId } from "@/store/tour-logic";

type Proxy = { px: number; py: number; pz: number; tx: number; ty: number; tz: number };


/**
 * Animates a proxy pose with GSAP and applies it to the camera in `useFrame`
 * (never tween camera.rotation). Interruptible: a new target kills the running tween
 * and starts from the current proxy values, so there is no jump.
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

  useEffect(() => {
    const p = proxy.current;

    const moveTo = (id: StationId | null, instant: boolean) => {
      const pose = getCameraPose(id);
      tween.current?.kill();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const target = {
        px: pose.position[0],
        py: pose.position[1],
        pz: pose.position[2],
        tx: pose.lookAt[0],
        ty: pose.lookAt[1],
        tz: pose.lookAt[2],
      };
      if (instant || reduced) {
        Object.assign(p, target);
        useTourStore.getState().setTransitioning(false);
        return;
      }
      useTourStore.getState().setTransitioning(true);
      tween.current = gsap.to(p, {
        ...target,
        // Matches the robot's walk (the store sets 1.4s for non-walk moves).
        duration: useTourStore.getState().transitionDuration,
        ease: "power2.inOut",
        overwrite: true,
        onComplete: () => useTourStore.getState().setTransitioning(false),
      });
    };

    // Align with whatever the store already says (Strict Mode remount, hot reload).
    moveTo(useTourStore.getState().currentStation, true);

    const unsubscribe = useTourStore.subscribe((state, prev) => {
      if (state.currentStation !== prev.currentStation) moveTo(state.currentStation, false);
    });

    return () => {
      unsubscribe();
      tween.current?.kill();
      tween.current = null;
      useTourStore.getState().setTransitioning(false);
    };
  }, []);

  useFrame(({ camera }) => {
    const p = proxy.current;
    camera.position.set(p.px, p.py, p.pz);
    camera.lookAt(p.tx, p.ty, p.tz);
  });

  return null;
}
