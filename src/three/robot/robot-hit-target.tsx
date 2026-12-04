"use client";

import { useEffect, useState } from "react";
import { useTourStore } from "@/store/tour-store";

/**
 * Invisible capsule that receives clicks for the robot (raycasting skinned meshes is unreliable).
 * Click while the guide is idle -> ask the question again. Mouse/touch convenience only: the HUD
 * "Ask the guide" button is the accessible path.
 */
export function RobotHitTarget({ height = 1.8, radius = 0.55 }: { height?: number; radius?: number }) {
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  return (
    <mesh
      position-y={height / 2}
      onClick={(e) => {
        const s = useTourStore.getState();
        if (s.guide.mode === "idle") {
          e.stopPropagation();
          s.askGuide();
        }
      }}
      onPointerOver={(e) => {
        if (useTourStore.getState().guide.mode === "idle") {
          e.stopPropagation();
          setHovered(true);
        }
      }}
      onPointerOut={() => setHovered(false)}
    >
      <capsuleGeometry args={[radius, Math.max(0.1, height - radius * 2), 4, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}
