"use client";

import { useEffect, useMemo, useRef, type ComponentRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import { Color, DoubleSide, MeshStandardMaterial } from "three";
import { useLiveTheme } from "../use-scene-theme";
import {
  ALCOVE_OUTER,
  CEILING_HEIGHT,
  CEILING_THICKNESS,
  COVE_HEIGHT,
  CORRIDOR_STRIP_WIDTH,
  cylinderThetaStart,
  entranceHalfAngle,
  galleryHalfAngle,
  ENTRANCE_THETA,
  GLASS_RADIUS,
  OCULUS_RADIUS,
  TRACK_RADIUS,
  WALL_HEIGHT,
} from "./layout";

const ARC_SEGMENTS = 96;
const MULLION_COUNT = 17;

/**
 * The fixed architecture: floor, curved back wall behind the alcoves, full-height glass facade
 * across the open front, ceiling with an oculus over the atrium, and the cove light that washes
 * the back wall. Everything is tinted from the live theme each frame, so the mansion changes with
 * the visitor's time of day without re-rendering React.
 */
export function Shell() {
  const live = useLiveTheme();

  const floor = useRef<ComponentRef<typeof MeshReflectorMaterial>>(null);
  const strip = useRef<MeshStandardMaterial>(null);
  const backWall = useRef<MeshStandardMaterial>(null);
  const ceiling = useRef<MeshStandardMaterial>(null);
  const glass = useRef<MeshStandardMaterial>(null);
  // Shared by every fin: one material to tint, and one to dispose.
  const mullion = useMemo(() => new MeshStandardMaterial({ roughness: 0.26, metalness: 0.88 }), []);
  const cove = useRef<MeshStandardMaterial>(null);
  const oculusRim = useRef<MeshStandardMaterial>(null);

  // Scratch colours: mutated in useFrame, never allocated there.
  const scratch = useMemo(
    () => ({ a: new Color(), b: new Color(), accent: new Color(), deep: new Color() }),
    [],
  );

  useEffect(() => () => mullion.dispose(), [mullion]);

  // The gallery (back wall + cove) covers the rooms; the glass covers everything else.
  const galleryHalf = galleryHalfAngle();
  const frontHalf = entranceHalfAngle();

  useFrame(() => {
    const { a, b, accent, deep } = scratch;

    // The interior reads as polished dark stone: the ground tone, deepened and desaturated.
    deep.copy(live.groundColor).multiplyScalar(0.55);
    // Accent comes from the sun so dawn is warm and night is electric, without a hex literal.
    accent.copy(live.sunColor);

    if (floor.current) {
      // Darker than the walls on purpose: the reflection is what should read on the floor, and a
      // bright base colour washes it straight back out.
      floor.current.color.copy(deep).multiplyScalar(0.62);
      // A touch of the sky bounces off a polished floor.
      floor.current.color.lerp(a.copy(live.skyBottom), 0.06);
    }
    if (strip.current) {
      // Cooled toward the sky so it reads as an inlaid light, not a white stripe.
      strip.current.color.copy(accent).lerp(a.copy(live.skyTop), 0.55);
      strip.current.emissive.copy(strip.current.color);
      // Brighter at night, when the sun is not doing the work.
      strip.current.emissiveIntensity = 0.1 + live.starsOpacity * 0.45;
    }
    if (backWall.current) {
      backWall.current.color.copy(deep).lerp(b.copy(live.ambientColor), 0.22);
    }
    if (ceiling.current) {
      // Well below the floor tone: a bright soffit dominates the frame from this camera height.
      ceiling.current.color.copy(deep).multiplyScalar(0.34);
    }
    if (glass.current) {
      glass.current.color.copy(live.skyBottom);
      glass.current.opacity = 0.12 + live.starsOpacity * 0.1;
      glass.current.emissive.copy(live.skyTop);
      glass.current.emissiveIntensity = 0.06 + live.starsOpacity * 0.12;
    }
    mullion.color.copy(deep).multiplyScalar(1.25);
    if (cove.current) {
      cove.current.emissive.copy(accent);
      cove.current.emissiveIntensity = 0.35 + live.starsOpacity * 1.1;
    }
    if (oculusRim.current) {
      oculusRim.current.color.copy(deep).multiplyScalar(0.7);
      oculusRim.current.emissive.copy(accent).lerp(b.copy(live.skyTop), 0.5);
      oculusRim.current.emissiveIntensity = 0.1 + live.starsOpacity * 0.35;
    }
  });

  return (
    <group name="mansion-shell">
      {/*
        Floor across the whole footprint, with a real planar reflection rather than a standard
        material. It is the largest surface in the frame by a wide margin, and a dark stone floor
        mirroring the lit rooms is the strongest single cue that an interior is expensive — an
        environment map alone only ever gave it a vague sheen.

        `resolution` and `blur` are the cost knobs: this re-renders the scene into a 512px buffer
        each frame and blurs it, which is the most expensive thing in the mansion. The blur is
        anisotropic (wide across, tighter along) so the reflection smears the way a polished floor
        does instead of mirroring sharply.
      */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[GLASS_RADIUS + 1.5, 96]} />
        <MeshReflectorMaterial
          ref={floor}
          resolution={512}
          blur={[420, 120]}
          mixBlur={1.1}
          mixStrength={2.6}
          depthScale={1}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.25}
          roughness={0.62}
          metalness={0.22}
        />
      </mesh>

      {/* Emissive guide strip inlaid along the corridor the robot walks. */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <ringGeometry args={[TRACK_RADIUS - CORRIDOR_STRIP_WIDTH, TRACK_RADIUS + CORRIDOR_STRIP_WIDTH, 128]} />
        <meshStandardMaterial ref={strip} roughness={0.4} metalness={0.1} toneMapped={false} />
      </mesh>

      {/* Curved back wall, closing the alcoves. */}
      <mesh position-y={WALL_HEIGHT / 2} receiveShadow castShadow>
        <cylinderGeometry
          args={[
            ALCOVE_OUTER,
            ALCOVE_OUTER,
            WALL_HEIGHT,
            ARC_SEGMENTS,
            1,
            true,
            cylinderThetaStart(0, galleryHalf),
            galleryHalf * 2,
          ]}
        />
        <meshStandardMaterial ref={backWall} side={DoubleSide} roughness={0.62} metalness={0.12} />
      </mesh>

      {/* Cove light: a thin emissive band washing the top of the back wall. */}
      <mesh position-y={COVE_HEIGHT}>
        <cylinderGeometry
          args={[
            ALCOVE_OUTER - 0.12,
            ALCOVE_OUTER - 0.12,
            0.1,
            ARC_SEGMENTS,
            1,
            true,
            cylinderThetaStart(0, galleryHalf - 0.02),
            (galleryHalf - 0.02) * 2,
          ]}
        />
        <meshStandardMaterial ref={cove} side={DoubleSide} toneMapped={false} />
      </mesh>

      {/* Glass curtain wall across the open front. */}
      <mesh position-y={WALL_HEIGHT / 2}>
        <cylinderGeometry
          args={[
            GLASS_RADIUS,
            GLASS_RADIUS,
            WALL_HEIGHT,
            ARC_SEGMENTS,
            1,
            true,
            cylinderThetaStart(ENTRANCE_THETA, frontHalf),
            frontHalf * 2,
          ]}
        />
        <meshStandardMaterial
          ref={glass}
          side={DoubleSide}
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0.25}
          depthWrite={false}
        />
      </mesh>

      <Mullions material={mullion} halfAngle={frontHalf} />

      {/* Ceiling ring: covers everything except the oculus over the atrium. */}
      <mesh rotation-x={-Math.PI / 2} position-y={CEILING_HEIGHT}>
        <ringGeometry args={[OCULUS_RADIUS, GLASS_RADIUS + 1.5, 96, 1]} />
        <meshStandardMaterial ref={ceiling} side={DoubleSide} roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Oculus rim. */}
      <mesh position-y={CEILING_HEIGHT - CEILING_THICKNESS / 2}>
        <cylinderGeometry args={[OCULUS_RADIUS, OCULUS_RADIUS, CEILING_THICKNESS, 72, 1, true]} />
        <meshStandardMaterial ref={oculusRim} side={DoubleSide} roughness={0.5} metalness={0.4} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Vertical fins along the glass facade. One shared material, repeated: cheap and reads as architecture. */
function Mullions({ material, halfAngle }: { material: MeshStandardMaterial; halfAngle: number }) {
  const transforms = useMemo(() => {
    const out: { position: [number, number, number]; rotationY: number }[] = [];
    for (let i = 0; i < MULLION_COUNT; i++) {
      const t = i / (MULLION_COUNT - 1);
      const theta = ENTRANCE_THETA - halfAngle + halfAngle * 2 * t;
      out.push({
        position: [GLASS_RADIUS * Math.sin(theta), WALL_HEIGHT / 2, -GLASS_RADIUS * Math.cos(theta)],
        rotationY: theta,
      });
    }
    return out;
  }, [halfAngle]);

  return (
    <group>
      {transforms.map((t, i) => (
        <mesh key={i} position={t.position} rotation-y={t.rotationY} material={material} castShadow>
          <boxGeometry args={[0.1, WALL_HEIGHT, 0.26]} />
        </mesh>
      ))}
    </group>
  );
}
