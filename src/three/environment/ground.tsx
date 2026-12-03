"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { MeshStandardMaterial } from "three";
import { ARC_RADIUS } from "../stations";
import { useLiveTheme } from "../use-scene-theme";

/** Large circular floor plus a subtle ring marking the station arc. */
export function Ground() {
  const live = useLiveTheme();
  const floor = useRef<MeshStandardMaterial>(null);
  const ring = useRef<MeshStandardMaterial>(null);

  useFrame(() => {
    floor.current?.color.copy(live.groundColor);
    ring.current?.color.copy(live.groundColor).multiplyScalar(1.35);
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[160, 64]} />
        <meshStandardMaterial ref={floor} roughness={0.95} metalness={0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
        <ringGeometry args={[ARC_RADIUS - 0.08, ARC_RADIUS + 0.08, 128]} />
        <meshStandardMaterial ref={ring} roughness={0.9} metalness={0} />
      </mesh>
    </group>
  );
}
