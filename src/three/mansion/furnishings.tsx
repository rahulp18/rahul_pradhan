"use client";

import type { MeshStandardMaterial } from "three";

/**
 * What makes an alcove read as a room rather than a lit back wall.
 *
 * Every `Feature` sits at local `z = -2.7`, flat against the back wall, which left the alcove's
 * 5.1 m of depth as bare floor — so from the atrium each room read as a panel, not an interior.
 * These are the furnishings that occupy that depth: a seating group on the left, a glass screen on
 * the right, a rug and low table through the middle, and a light column near the threshold.
 *
 * Authored in the alcove's local space, the same convention as `features.tsx`: the group is placed
 * at the station and yawed by `facingY`, so local `+z` looks back at the atrium and `-z` runs
 * deeper into the room.
 *
 * Two constraints the layout has to respect, because the alcove is a ring sector rather than a box:
 *  - **It narrows toward the front.** Half-width is about `0.2243 * radius`, so 1.6 m at the
 *    threshold against 2.6 m at the back wall. Anything wide has to sit deep.
 *  - **The guide stands at local (+1.0, +1.0)** (`STAND_RADIUS`/`STAND_SHIFT` in `robot/path.ts`).
 *    The front-right quadrant is kept clear so the guide never stands inside the furniture.
 */
export type FurnishingMaterials = {
  shell: MeshStandardMaterial;
  accent: MeshStandardMaterial;
  glass: MeshStandardMaterial;
};

export function Furnishings({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group name="furnishings">
      <Rug mats={mats} />
      <Lounge mats={mats} />
      <LowTable mats={mats} />
      <Screen mats={mats} />
      <LightColumn mats={mats} />
    </group>
  );
}

/** Inlaid floor panel with a lit border: anchors the seating group and catches the room's accent. */
function Rug({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group position={[-0.2, 0, -1.2]}>
      <mesh position-y={0.025} material={mats.shell} receiveShadow>
        <boxGeometry args={[3.0, 0.05, 2.2]} />
      </mesh>
      {[-1.1, 1.1].map((z) => (
        <mesh key={z} position={[0, 0.055, z]} material={mats.accent}>
          <boxGeometry args={[3.0, 0.015, 0.05]} />
        </mesh>
      ))}
    </group>
  );
}

/** Low bench along the left wall, with a lit reveal beneath the seat so it appears to float. */
function Lounge({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group position={[-1.55, 0, -1.0]}>
      <mesh position-y={0.44} material={mats.shell} castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.14, 1.6]} />
      </mesh>
      <mesh position={[-0.38, 0.78, 0]} material={mats.shell} castShadow>
        <boxGeometry args={[0.16, 0.66, 1.6]} />
      </mesh>
      {/* Reveal under the seat: the bench reads as cantilevered rather than a block on the floor. */}
      <mesh position-y={0.3} material={mats.accent}>
        <boxGeometry args={[0.8, 0.03, 1.4]} />
      </mesh>
    </group>
  );
}

/** Glass-topped low table on the rug. */
function LowTable({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group position={[-0.1, 0, -1.2]}>
      <mesh position-y={0.4} material={mats.glass}>
        <boxGeometry args={[1.05, 0.04, 0.68]} />
      </mesh>
      <mesh position-y={0.2} material={mats.shell} castShadow>
        <boxGeometry args={[0.14, 0.4, 0.44]} />
      </mesh>
    </group>
  );
}

/** Full-height glass screen dividing the right of the room, in lit metal rails. */
function Screen({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group position={[1.85, 0, -1.0]}>
      <mesh position-y={1.25} material={mats.glass}>
        <boxGeometry args={[0.05, 2.3, 1.5]} />
      </mesh>
      {[0.08, 2.42].map((y) => (
        <mesh key={y} position-y={y} material={mats.accent}>
          <boxGeometry args={[0.09, 0.05, 1.5]} />
        </mesh>
      ))}
    </group>
  );
}

/** Slim light column near the threshold, on the opposite side to the guide. */
function LightColumn({ mats }: { mats: FurnishingMaterials }) {
  return (
    <group position={[-1.35, 0, 0.35]}>
      <mesh position-y={1.15} material={mats.accent}>
        <boxGeometry args={[0.07, 2.3, 0.07]} />
      </mesh>
      <mesh position-y={0.04} material={mats.shell} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.26, 0.08, 16]} />
      </mesh>
    </group>
  );
}
