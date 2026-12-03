"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Quaternion, Vector3, type Object3D } from "three";
import { useTourStore } from "@/store/tour-store";
import { computeLook, lookWeightFor, smoothFactor, type Look } from "./look-math";

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const BOB_AMPLITUDE = MathUtils.degToRad(3);
const BOB_HZ = 4;

/**
 * Makes the head follow the camera, layered ON TOP of the animation. It must run after the mixer has written
 * the pose, so call it after `useRobotAnimation` in the same component (same-priority frame callbacks run in
 * registration order; never use a positive priority: that stops R3F's automatic rendering).
 *
 * The rotation is built in the robot-root frame (yaw about up, pitch about the robot's x axis) and converted
 * into the head bone's parent space, so it works no matter how the bone's local axes are oriented.
 */
export function useHeadLook(
  root: RefObject<Object3D | null>,
  head: Object3D | null,
  /** True when no animation writes this bone (primitive fallback): restore its base rotation each frame. */
  restoreBase = false,
): void {
  const base = useRef(new Quaternion());
  const hasBase = useRef(false);
  const reduced = useRef(false);
  const tmp = useRef({
    headPos: new Vector3(),
    dir: new Vector3(),
    qHead: new Quaternion(),
    qRoot: new Quaternion(),
    qRootInv: new Quaternion(),
    qParent: new Quaternion(),
    qDelta: new Quaternion(),
    qPitch: new Quaternion(),
    qWorld: new Quaternion(),
    look: { yaw: 0, pitch: 0, weight: 1 } as Look,
    yaw: 0,
    pitch: 0,
    weight: 0,
    bob: 0,
  });

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useFrame(({ camera, clock }, rawDt) => {
    const r = root.current;
    if (!r || !head || !head.parent) return;
    const dt = Math.min(rawDt, 0.1);
    const k = tmp.current;
    const store = useTourStore.getState();

    if (restoreBase) {
      if (!hasBase.current) {
        base.current.copy(head.quaternion);
        hasBase.current = true;
      }
      head.quaternion.copy(base.current);
    }
    head.updateWorldMatrix(true, false);
    head.getWorldPosition(k.headPos);
    head.getWorldQuaternion(k.qHead);
    r.getWorldQuaternion(k.qRoot);
    k.qRootInv.copy(k.qRoot).invert();

    k.dir.copy(camera.position).sub(k.headPos).applyQuaternion(k.qRootInv);
    computeLook(k.dir.x, k.dir.y, k.dir.z, k.look);

    const targetWeight = lookWeightFor(store.guide.mode) * k.look.weight;
    const f = smoothFactor(8, dt);
    k.weight += (targetWeight - k.weight) * f;
    k.yaw += (k.look.yaw - k.yaw) * f;
    k.pitch += (k.look.pitch - k.pitch) * f;

    const bobTarget = store.guide.mode === "talking" && store.speechTyping && !reduced.current ? 1 : 0;
    k.bob += (bobTarget - k.bob) * smoothFactor(6, dt);
    const bob = k.bob * BOB_AMPLITUDE * Math.sin(clock.elapsedTime * Math.PI * 2 * BOB_HZ);

    // Delta in root frame -> world -> head parent space, applied on top of the animated pose.
    k.qDelta.setFromAxisAngle(Y_AXIS, k.yaw * k.weight);
    k.qPitch.setFromAxisAngle(X_AXIS, -(k.pitch * k.weight + bob));
    k.qDelta.multiply(k.qPitch);
    k.qWorld.copy(k.qRoot).multiply(k.qDelta).multiply(k.qRootInv).multiply(k.qHead);
    head.parent.getWorldQuaternion(k.qParent).invert();
    head.quaternion.copy(k.qParent).multiply(k.qWorld);
  });
}
