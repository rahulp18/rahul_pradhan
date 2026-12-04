"use client";

import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import type { AnimationClip, Bone, Group, Mesh, Object3D, SkinnedMesh } from "three";
import { resolveClips, type ResolvedClips } from "./clips";
import { ROBOT_HEAD_BONE, ROBOT_MODEL_URL, ROBOT_SCALE } from "./model";
import { RobotFallback } from "./robot-fallback";
import { RobotHitTarget } from "./robot-hit-target";
import { useRobotAnimation } from "./use-robot-animation";
import { useGuideRig } from "./use-guide-rig";

type RobotGltf = { scene: Group; animations: AnimationClip[] };

// Warm the HTTP cache as soon as the canvas chunk loads. (drei's `useGLTF.preload` leaves an unhandled
// promise rejection in the console when the file fails, which would hide the fallback guide's graceful path.)
// useGLTF below uses Meshopt (on) and Draco (off: no CDN decoder).
if (typeof window !== "undefined") void fetch(ROBOT_MODEL_URL).catch(() => {});

/** The robot has its own boundary so a model failure shows the fallback guide, not the landing page. */
class RobotBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    if (process.env.NODE_ENV === "development") console.error("Robot model failed, using fallback guide:", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function RobotGuide() {
  return (
    <RobotBoundary fallback={<RobotFallback />}>
      <Suspense fallback={null}>
        <ModelGuide />
      </Suspense>
    </RobotBoundary>
  );
}

function ModelGuide() {
  const gltf = useGLTF(ROBOT_MODEL_URL, false, true) as unknown as RobotGltf;
  const resolved = useMemo(() => resolveClips(gltf.animations.map((a) => a.name)), [gltf]);
  if (!resolved.ok) throw new Error("Robot model is missing the required idle/walk clips");
  return <ModelBody gltf={gltf} resolved={resolved} />;
}

function ModelBody({ gltf, resolved }: { gltf: RobotGltf; resolved: ResolvedClips }) {
  const root = useRef<Group>(null);
  const anim = useRobotAnimation(gltf.animations, root, resolved.clips);

  const head = useMemo(() => findBone(gltf.scene, ROBOT_HEAD_BONE), [gltf]);

  if (process.env.NODE_ENV === "development" && resolved.missing.length > 0) {
    warnOnce(`Robot clips missing (using fallbacks): ${resolved.missing.join(", ")}`);
  }

  // Mover, head look (after the mixer), speech anchor, brain, readiness.
  useGuideRig(root, anim, head, 0.85);

  // One-time mesh setup: shadows on, skinned meshes never frustum-culled (bind-pose bounds are wrong while animating).
  useLayoutEffect(() => {
    gltf.scene.traverse((o: Object3D) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      if ((mesh as SkinnedMesh).isSkinnedMesh) mesh.frustumCulled = false;
    });
  }, [gltf]);

  return (
    <group ref={root}>
      {/* Soft fill light that travels with the guide so it stays readable in the dim phases. */}
      <pointLight position={[0, 2.4, 1.8]} intensity={5} distance={8} decay={2} />
      <RobotHitTarget />
      <group scale={ROBOT_SCALE}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  );
}

function findBone(scene: Object3D, name: string): Bone | null {
  let found: Bone | null = null;
  scene.traverse((o) => {
    const bone = o as Bone;
    if (!found && bone.isBone && bone.name === name) found = bone;
  });
  return found;
}

let warned = false;
function warnOnce(message: string): void {
  if (warned) return;
  warned = true;
  console.warn(message);
}
