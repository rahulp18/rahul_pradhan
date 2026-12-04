"use client";

import { RobotHitTarget } from "./robot-hit-target";
import { useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { NULL_ANIMATION } from "./use-robot-animation";
import { useGuideRig } from "./use-guide-rig";

/** Simple primitive guide used when the GLB fails: glides with the same mover, head still looks at the camera. */
export function RobotFallback() {
  const root = useRef<Group>(null);
  const [head, setHead] = useState<Mesh | null>(null);
  useGuideRig(root, NULL_ANIMATION, head, 0.45, true);

  return (
    <group ref={root}>
      <RobotHitTarget height={1.8} radius={0.45} />
      <mesh position-y={0.75} castShadow>
        <capsuleGeometry args={[0.28, 0.75, 8, 20]} />
        <meshStandardMaterial color="#e8e8ee" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh ref={setHead} position-y={1.55} castShadow>
        <sphereGeometry args={[0.24, 28, 20]} />
        <meshStandardMaterial color="#f4f4f8" roughness={0.4} metalness={0.15} />
        <mesh position={[-0.09, 0.03, 0.2]}>
          <sphereGeometry args={[0.04, 12, 8]} />
          <meshStandardMaterial color="#222" emissive="#7dd3fc" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0.09, 0.03, 0.2]}>
          <sphereGeometry args={[0.04, 12, 8]} />
          <meshStandardMaterial color="#222" emissive="#7dd3fc" emissiveIntensity={1.6} />
        </mesh>
      </mesh>
    </group>
  );
}
