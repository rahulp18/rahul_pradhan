"use client";

import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { oklch } from "@/three/color";
import type { StationId } from "@/store/tour-logic";

/**
 * Per-room materials, owned outside React.
 *
 * They have to live here rather than in a `useMemo` or a ref: `useFrame` writes to them every
 * frame, and the React Compiler rules forbid both mutating a memoised value after render and
 * reading `ref.current` during render. A module-level cache is the pattern this project already
 * uses for values that are mutated outside the React tree (`use-scene-theme.ts`, `robot-pose.ts`).
 *
 * The cache is keyed by room, so a canvas remount reuses the same materials instead of leaking a
 * new set. `disposeRoomMaterials()` is for a genuine teardown.
 *
 * Roughness and metalness assume the scene has an environment map (`environment/env-map.tsx`);
 * without one these surfaces have nothing to reflect and render flat.
 */
export type RoomMaterials = {
  /** Stone: the room's structure and the body of its feature. */
  shell: MeshStandardMaterial;
  /** Emissive, tone mapping off: thin strips and the glowing parts of the feature. */
  accent: MeshStandardMaterial;
  /**
   * The big lit panel on the back wall. Its own material because it covers square metres, not
   * centimetres: with `toneMapped: false` and the accent's intensity it blows out to a white
   * screen and flattens the whole room.
   */
  panel: MeshStandardMaterial;
  floor: MeshStandardMaterial;
  fin: MeshStandardMaterial;
  /** Furniture glass: the table top and the room screen. Transparent, so it never writes depth. */
  glass: MeshStandardMaterial;
  /** The room's hue, and scratch colours mutated in `useFrame` so nothing allocates per frame. */
  hue: Color;
  deep: Color;
  tmp: Color;
};

const cache = new Map<StationId, RoomMaterials>();

export function getRoomMaterials(id: StationId, hueDeg: number): RoomMaterials {
  let m = cache.get(id);
  if (!m) {
    m = {
      shell: new MeshStandardMaterial({ roughness: 0.44, metalness: 0.34 }),
      accent: new MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.1,
        side: DoubleSide,
        toneMapped: false,
      }),
      panel: new MeshStandardMaterial({ roughness: 0.5, metalness: 0.05, side: DoubleSide }),
      floor: new MeshStandardMaterial({ roughness: 0.14, metalness: 0.52 }),
      fin: new MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 }),
      glass: new MeshStandardMaterial({
        roughness: 0.06,
        metalness: 0.22,
        transparent: true,
        opacity: 0.24,
        side: DoubleSide,
        depthWrite: false,
      }),
      // OKLCH, not HSL: a fixed HSL lightness swings by a third of a stop across the
      // blue -> magenta sweep, which made some rooms read as lit and others as dim.
      // A fixed OKLCH L keeps all six at the same apparent brightness.
      hue: oklch(0.68, 0.17, hueDeg),
      deep: new Color(),
      tmp: new Color(),
    };
    cache.set(id, m);
  }
  return m;
}

export function disposeRoomMaterials(): void {
  for (const m of cache.values()) {
    m.shell.dispose();
    m.accent.dispose();
    m.panel.dispose();
    m.floor.dispose();
    m.fin.dispose();
    m.glass.dispose();
  }
  cache.clear();
}
