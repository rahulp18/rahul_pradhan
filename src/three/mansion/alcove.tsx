"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type PointLight } from "three";
import { useTourStore } from "@/store/tour-store";
import { STATIONS } from "../stations";
import { useLiveTheme } from "../use-scene-theme";
import { Feature } from "./features";
import { Furnishings } from "./furnishings";
import { getRoomMaterials } from "./room-materials";
import {
  ALCOVE_INNER,
  ALCOVE_OUTER,
  alcoveHalfAngle,
  cylinderThetaStart,
  ringThetaStart,
  WALL_HEIGHT,
  type RoomDef,
} from "./layout";

const RADIAL_DEPTH = ALCOVE_OUTER - ALCOVE_INNER;
const RADIAL_MID = (ALCOVE_OUTER + ALCOVE_INNER) / 2;
const FIN_THICKNESS = 0.16;

/**
 * One room off the ring corridor: its floor plate, the two divider fins that separate it from its
 * neighbours, a lit panel on the back wall, and the feature that gives it its identity.
 *
 * Each room owns two materials — stone and accent — tinted every frame from the live theme and the
 * room's hue. A room the owner has no content for is dimmed rather than removed, so the
 * architecture stays symmetrical.
 */
export function Alcove({ room, available }: { room: RoomDef; available: boolean }) {
  const live = useLiveTheme();
  const active = useTourStore((s) => s.currentStation === room.id);

  const half = alcoveHalfAngle();
  const station = STATIONS[room.id];

  const mats = getRoomMaterials(room.id, room.hue);

  const light = useRef<PointLight>(null);
  const glow = useRef(0);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useFrame((_, dt) => {
    // Looked up inside the frame callback, not closed over: the React Compiler rules forbid a
    // frame callback mutating a local bound during render. A Map lookup per frame is free.
    const m = getRoomMaterials(room.id, room.hue);
    // Eased 0..1 "this room is the one being visited".
    glow.current = MathUtils.damp(glow.current, activeRef.current ? 1 : 0, 6, Math.min(dt, 0.1));
    const g = glow.current;
    const dim = available ? 1 : 0.45;

    m.deep.copy(live.groundColor).multiplyScalar(0.6);

    // These were lifted hard (1.55x and 1.2x) back when the rooms had no environment light and
    // read as dark-on-dark. The env map now does that job with direction and colour, so the lift
    // is dialled back: stacking the two is what turned the navy interior milky pale.
    m.shell.color.copy(m.deep).lerp(m.tmp.copy(m.hue), 0.18 + g * 0.1).multiplyScalar(0.95);
    m.floor.color.copy(m.deep).lerp(m.tmp.copy(m.hue), 0.12 + g * 0.14).multiplyScalar(0.8);
    m.fin.color.copy(m.deep).multiplyScalar(1.35);

    m.accent.color.copy(m.hue);
    m.accent.emissive.copy(m.hue);
    // Night and the active room both push the accent up; an empty room stays quiet.
    m.accent.emissiveIntensity = (0.3 + live.starsOpacity * 0.8 + g * 0.9) * dim;

    // Much gentler than the strips: this is a large surface, so it lights the room rather than
    // becoming the thing you look at.
    m.panel.color.copy(m.deep).lerp(m.tmp.copy(m.hue), 0.5);
    m.panel.emissive.copy(m.hue);
    m.panel.emissiveIntensity = (0.1 + live.starsOpacity * 0.3 + g * 0.22) * dim;

    // Furniture glass: tinted by the room, and a touch more present at night.
    m.glass.color.copy(m.deep).lerp(m.tmp.copy(m.hue), 0.45).multiplyScalar(1.4);
    m.glass.opacity = (0.2 + live.starsOpacity * 0.12) * dim;

    const l = light.current;
    if (l) {
      l.color.copy(m.hue);
      // Always on, not just for the active room: every room has to be legible from the atrium.
      // These are physically-correct lights (`decay = 2`), so the useful range is watt-like, not
      // 0-1. Halved once the env map arrived, and the range pulled in to 7.5 m so each room's key
      // light stays in its own room. It reached across the atrium before and left unmotivated
      // pools on the floor, which the floor's reflection would now mirror back as well.
      l.intensity = (3.5 + g * 6 + live.starsOpacity * 6) * dim;
      l.visible = true;
    }
  });

  return (
    <group name={`alcove-${room.id}`}>
      {/* Floor plate: a ring sector between the corridor and the back wall. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.008} receiveShadow>
        <ringGeometry args={[ALCOVE_INNER, ALCOVE_OUTER, 48, 1, ringThetaStart(room.theta, half), half * 2]} />
        <primitive object={mats.floor} attach="material" />
      </mesh>

      {/* Threshold strip where the alcove meets the corridor. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.016}>
        <ringGeometry args={[ALCOVE_INNER - 0.07, ALCOVE_INNER + 0.07, 48, 1, ringThetaStart(room.theta, half), half * 2]} />
        <primitive object={mats.accent} attach="material" />
      </mesh>

      {/* Divider fins. `π - θ` points the box's local +z along the outward radius. */}
      {[room.theta - half, room.theta + half].map((theta) => (
        <mesh
          key={theta}
          position={[RADIAL_MID * Math.sin(theta), WALL_HEIGHT / 2, -RADIAL_MID * Math.cos(theta)]}
          rotation-y={Math.PI - theta}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[FIN_THICKNESS, WALL_HEIGHT, RADIAL_DEPTH]} />
          <primitive object={mats.fin} attach="material" />
        </mesh>
      ))}

      {/* Lit panel on the back wall, just inside it. */}
      <mesh position-y={WALL_HEIGHT * 0.42}>
        <cylinderGeometry
          args={[
            ALCOVE_OUTER - 0.06,
            ALCOVE_OUTER - 0.06,
            WALL_HEIGHT * 0.52,
            32,
            1,
            true,
            cylinderThetaStart(room.theta, half * 0.72),
            half * 1.44,
          ]}
        />
        <primitive object={mats.panel} attach="material" />
      </mesh>

      {/* The room's contents, authored in local space (local +z looks back at the atrium):
          the furnishings that fill its depth, plus the feature that gives it its identity. */}
      <group position={station.position} rotation-y={station.facingY}>
        <Furnishings mats={{ shell: mats.shell, accent: mats.accent, glass: mats.glass }} />
        <Feature feature={room.feature} mats={{ shell: mats.shell, accent: mats.accent }} />
      </group>

      {/* One unshadowed fill light per room; it brightens further for the room being visited. */}
      <pointLight
        ref={light}
        position={[station.position[0] * 1.08, 3.1, station.position[2] * 1.08]}
        distance={7.5}
        decay={2}
        intensity={0}
      />
    </group>
  );
}
