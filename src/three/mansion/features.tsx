"use client";

import type { MeshStandardMaterial } from "three";
import type { RoomFeature } from "./layout";

/**
 * The object each room is built around, so no two rooms read the same.
 *
 * Authored in the alcove's local space: the group is placed at the station and yawed by
 * `facingY`, which points local `+z` at the atrium. So the back wall is behind at local `-z`,
 * and the visitor looks in along `+z`.
 *
 * `shell` is the room's stone material and `accent` its emissive material; both are owned and
 * tinted by `<Alcove>`, so these are pure geometry and cost nothing per frame.
 */
export type FeatureMaterials = { shell: MeshStandardMaterial; accent: MeshStandardMaterial };

export function Feature({ feature, mats }: { feature: RoomFeature; mats: FeatureMaterials }) {
  switch (feature) {
    case "niche":
      return <Niche mats={mats} />;
    case "timeline":
      return <Timeline mats={mats} />;
    case "archive":
      return <Archive mats={mats} />;
    case "plinths":
      return <Plinths mats={mats} />;
    case "workbench":
      return <Workbench mats={mats} />;
    case "garden":
      return <Garden mats={mats} />;
    default: {
      const exhaustive: never = feature;
      return exhaustive;
    }
  }
}

/** About: a tall backlit portrait niche cut into the back wall. */
function Niche({ mats }: { mats: FeatureMaterials }) {
  return (
    <group position-z={-2.9}>
      <mesh position-y={1.9} material={mats.accent}>
        <planeGeometry args={[1.9, 3.2]} />
      </mesh>
      <mesh position-y={1.9} position-z={0.06} material={mats.shell} castShadow>
        <boxGeometry args={[2.3, 3.6, 0.12]} />
      </mesh>
      <mesh position-y={0.09} material={mats.shell} receiveShadow castShadow>
        <boxGeometry args={[2.6, 0.18, 0.9]} />
      </mesh>
    </group>
  );
}

/** Experience: a vertical rail with notches, one per step of the career. */
function Timeline({ mats }: { mats: FeatureMaterials }) {
  const notches = [0.7, 1.4, 2.1, 2.8, 3.5];
  return (
    <group position-z={-2.7}>
      <mesh position-y={2.1} material={mats.accent}>
        <boxGeometry args={[0.07, 4, 0.07]} />
      </mesh>
      {notches.map((y, i) => (
        <group key={y}>
          <mesh position={[i % 2 === 0 ? 0.55 : -0.55, y, 0]} material={mats.shell} castShadow>
            <boxGeometry args={[1, 0.1, 0.24]} />
          </mesh>
          <mesh position={[i % 2 === 0 ? 1.03 : -1.03, y, 0]} material={mats.accent}>
            <boxGeometry args={[0.12, 0.12, 0.26]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Education: a lit archive grid of recessed cases. */
function Archive({ mats }: { mats: FeatureMaterials }) {
  const cols = [-1.1, 0, 1.1];
  const rows = [0.85, 1.95, 3.05];
  return (
    <group position-z={-2.8}>
      {rows.map((y) =>
        cols.map((x) => (
          <group key={`${x}:${y}`} position={[x, y, 0]}>
            <mesh material={mats.accent}>
              <planeGeometry args={[0.82, 0.82]} />
            </mesh>
            <mesh position-z={0.07} material={mats.shell} castShadow>
              <boxGeometry args={[1, 1, 0.14]} />
            </mesh>
          </group>
        )),
      )}
      <mesh position-y={0.1} material={mats.shell} receiveShadow>
        <boxGeometry args={[3.5, 0.2, 0.8]} />
      </mesh>
    </group>
  );
}

/** Projects: three display plinths with lit tops, staggered in depth. */
function Plinths({ mats }: { mats: FeatureMaterials }) {
  const items: { x: number; z: number; h: number }[] = [
    { x: -1.25, z: -2.5, h: 1.05 },
    { x: 0.15, z: -3.1, h: 1.45 },
    { x: 1.5, z: -2.4, h: 0.85 },
  ];
  return (
    <group>
      {items.map((it) => (
        <group key={`${it.x}`} position={[it.x, 0, it.z]}>
          <mesh position-y={it.h / 2} material={mats.shell} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.5, it.h, 20]} />
          </mesh>
          <mesh position-y={it.h + 0.02} rotation-x={-Math.PI / 2} material={mats.accent}>
            <circleGeometry args={[0.4, 20]} />
          </mesh>
          <mesh position-y={it.h + 0.42} material={mats.accent}>
            <icosahedronGeometry args={[0.28, 0]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Skills: a workbench slab with a lit tool rail above it. */
function Workbench({ mats }: { mats: FeatureMaterials }) {
  const pegs = [-1.2, -0.6, 0, 0.6, 1.2];
  return (
    <group position-z={-2.6}>
      <mesh position-y={0.95} material={mats.shell} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.16, 1]} />
      </mesh>
      <mesh position={[-1.5, 0.45, 0]} material={mats.shell} castShadow>
        <boxGeometry args={[0.16, 0.9, 0.9]} />
      </mesh>
      <mesh position={[1.5, 0.45, 0]} material={mats.shell} castShadow>
        <boxGeometry args={[0.16, 0.9, 0.9]} />
      </mesh>
      <mesh position-y={1.08} material={mats.accent}>
        <boxGeometry args={[3.2, 0.03, 0.9]} />
      </mesh>
      <mesh position-y={2.5} material={mats.shell} castShadow>
        <boxGeometry args={[3.4, 0.09, 0.14]} />
      </mesh>
      {pegs.map((x) => (
        <mesh key={x} position={[x, 2.18, 0]} material={mats.accent}>
          <boxGeometry args={[0.07, 0.55, 0.07]} />
        </mesh>
      ))}
    </group>
  );
}

/** Contact: planters and a lit lattice, the garden at the end of the tour. */
function Garden({ mats }: { mats: FeatureMaterials }) {
  const boxes = [-1.3, 0, 1.3];
  const bars = [-1.4, -0.7, 0, 0.7, 1.4];
  return (
    <group position-z={-2.7}>
      {boxes.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position-y={0.32} material={mats.shell} castShadow receiveShadow>
            <boxGeometry args={[1.1, 0.64, 0.8]} />
          </mesh>
          <mesh position-y={0.66} rotation-x={-Math.PI / 2} material={mats.accent}>
            <planeGeometry args={[0.95, 0.65]} />
          </mesh>
          <mesh position-y={1.05} material={mats.accent}>
            <sphereGeometry args={[0.3, 14, 10]} />
          </mesh>
        </group>
      ))}
      <mesh position-y={2.4} material={mats.shell} castShadow>
        <boxGeometry args={[3.4, 0.08, 0.12]} />
      </mesh>
      {bars.map((x) => (
        <mesh key={x} position={[x, 1.75, 0]} material={mats.accent}>
          <boxGeometry args={[0.04, 1.3, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}
