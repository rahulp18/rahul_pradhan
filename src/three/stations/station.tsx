"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { Color, MathUtils, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from "three";
import { useTourStore } from "@/store/tour-store";
import { ROOMS } from "../mansion/layout";
import type { StationDef } from "../stations";
import { labelPortal } from "../label-portal";
import { useLiveTheme } from "../use-scene-theme";

const PEDESTAL_RADIUS = 1.15;
const PEDESTAL_HEIGHT = 0.42;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Placeholder station: pedestal + floor ring + DOM label chip.
 * The label is a drei <Html> chip (no font fetch; troika <Text> would pull its default font from a CDN).
 * The chip is decorative (`aria-hidden`): the HUD is the accessible interface.
 */
export function Station({ def, available }: { def: StationDef; available: boolean }) {
  const live = useLiveTheme();
  const active = useTourStore((s) => s.currentStation === def.id);
  const [hovered, setHovered] = useState(false);

  const pedestal = useRef<Mesh>(null);
  const ringMat = useRef<MeshBasicMaterial>(null);
  const pedestalMat = useRef<MeshStandardMaterial>(null);
  const activeRef = useRef(active);
  const hoverRef = useRef(hovered);
  const glow = useRef(0);
  const reduced = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    hoverRef.current = hovered;
  }, [hovered]);
  useEffect(() => {
    reduced.current = prefersReducedMotion();
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  // Tint per station: the room's own hue, so the dais matches its alcove. All six hues sit in the
  // electric-blue -> violet band defined in `mansion/layout.ts` (no hex literals).
  const room = ROOMS[def.id];
  const tint = useMemo(() => new Color().setHSL(room.hue / 360, 0.62, 0.58), [room.hue]);

  useFrame(({ clock }, dt) => {
    const target = activeRef.current ? 1 : hoverRef.current ? 0.45 : 0;
    glow.current = MathUtils.damp(glow.current, target, 6, dt);
    const pulse = activeRef.current && !reduced.current ? 0.12 * Math.sin(clock.elapsedTime * 2.4) : 0;

    const pm = pedestalMat.current;
    if (pm) {
      pm.color.copy(live.groundColor).lerp(tint, 0.12).multiplyScalar(1.5);
      pm.emissive.copy(tint);
      pm.emissiveIntensity = glow.current * (0.35 + pulse);
    }
    const rm = ringMat.current;
    if (rm) {
      rm.color.copy(tint);
      rm.opacity = available ? 0.18 + glow.current * 0.62 : 0;
    }
  });

  return (
    <group position={def.position as [number, number, number]} rotation-y={def.facingY}>
      <mesh
        ref={pedestal}
        position-y={PEDESTAL_HEIGHT / 2}
        castShadow
        receiveShadow
        onClick={
          available
            ? (e) => {
                e.stopPropagation();
                useTourStore.getState().goToStation(def.id);
              }
            : undefined
        }
        onPointerOver={
          available
            ? (e) => {
                e.stopPropagation();
                setHovered(true);
                document.body.style.cursor = "pointer";
              }
            : undefined
        }
        onPointerOut={
          available
            ? () => {
                setHovered(false);
                document.body.style.cursor = "";
              }
            : undefined
        }
      >
        <cylinderGeometry args={[PEDESTAL_RADIUS, PEDESTAL_RADIUS * 1.08, PEDESTAL_HEIGHT, 48]} />
        <meshStandardMaterial
          ref={pedestalMat}
          roughness={0.55}
          metalness={0.05}
          transparent={!available}
          opacity={available ? 1 : 0.35}
        />
      </mesh>

      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <ringGeometry args={[PEDESTAL_RADIUS * 1.35, PEDESTAL_RADIUS * 1.6, 64]} />
        <meshBasicMaterial ref={ringMat} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>

      <Html
        position={[0, PEDESTAL_HEIGHT + 1.35, 0]}
        center
        portal={labelPortal as React.RefObject<HTMLElement>}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div
          aria-hidden
          className={`select-none whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium shadow-md backdrop-blur-md transition-all duration-300 motion-reduce:transition-none ${
            available ? "bg-background/90 text-foreground" : "bg-background/70 text-muted-foreground opacity-60"
          } ${active ? "scale-110 border-phase-accent" : "scale-100 border-border"}`}
        >
          {room.roomName}
        </div>
      </Html>
    </group>
  );
}
