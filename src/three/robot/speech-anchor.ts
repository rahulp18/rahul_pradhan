"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Object3D } from "three";
import { useTourStore } from "@/store/tour-store";
import { speechBubbleAnchor } from "./robot-pose";

const MARGIN = 16;
/** Keep the bubble below the top HUD chips and above the bottom control bar. */
const TOP_RESERVED = 76;
const BOTTOM_RESERVED = 104;

/**
 * Positions the DOM speech bubble above the robot's head by projecting a world point to screen space and
 * writing a transform straight to the element (no React state per frame). Approach recorded in memory:
 * own projection, not drei <Html>, because the bubble needs viewport clamping and tail alignment.
 */
export function useSpeechAnchor(head: Object3D | null, heightAboveHead: number): void {
  const point = useRef(new Vector3());

  useFrame(({ camera, size }) => {
    const el = speechBubbleAnchor.el;
    if (!el || !head) return;
    if (useTourStore.getState().guide.mode !== "talking") return;

    head.getWorldPosition(point.current);
    point.current.y += heightAboveHead;
    point.current.project(camera);
    const visible = point.current.z < 1 && Math.abs(point.current.x) < 1.15 && Math.abs(point.current.y) < 1.15;
    if (!visible) {
      el.style.visibility = "hidden";
      return;
    }
    const sx = (point.current.x * 0.5 + 0.5) * size.width;
    const sy = (-point.current.y * 0.5 + 0.5) * size.height;
    const w = speechBubbleAnchor.width;
    const h = speechBubbleAnchor.height;
    const left = Math.min(Math.max(sx - w / 2, MARGIN), Math.max(MARGIN, size.width - MARGIN - w));
    const top = Math.min(
      Math.max(sy - h - 14, TOP_RESERVED),
      Math.max(TOP_RESERVED, size.height - BOTTOM_RESERVED - h),
    );
    const tail = Math.min(Math.max(sx - left, 22), Math.max(22, w - 22));
    el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    el.style.setProperty("--tail-x", `${tail.toFixed(1)}px`);
    el.style.visibility = "visible";
  });
}
