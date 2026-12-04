"use client";

import { Color, DoubleSide, MeshStandardMaterial } from "three";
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
      shell: new MeshStandardMaterial({ roughness: 0.6, metalness: 0.25 }),
      accent: new MeshStandardMaterial({
        roughness: 0.35,
        metalness: 0.1,
        side: DoubleSide,
        toneMapped: false,
      }),
      panel: new MeshStandardMaterial({ roughness: 0.5, metalness: 0.05, side: DoubleSide }),
      floor: new MeshStandardMaterial({ roughness: 0.25, metalness: 0.45 }),
      fin: new MeshStandardMaterial({ roughness: 0.7, metalness: 0.15 }),
      hue: new Color().setHSL(hueDeg / 360, 0.62, 0.58),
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
  }
  cache.clear();
}
