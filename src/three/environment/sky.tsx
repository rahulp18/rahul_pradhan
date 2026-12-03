"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, BufferAttribute, BufferGeometry, Color, Points, PointsMaterial, ShaderMaterial } from "three";
import { useLiveTheme } from "../use-scene-theme";

const VERTEX = /* glsl */ `
  varying float vH;
  void main() {
    vH = normalize(position).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  varying float vH;
  void main() {
    float t = smoothstep(-0.05, 0.75, vH);
    gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Gradient sky dome (no HDRI download) that follows the live theme. */
export function SkyDome() {
  const live = useLiveTheme();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { topColor: { value: new Color() }, bottomColor: { value: new Color() } },
        side: BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );

  useFrame(() => {
    (material.uniforms.topColor!.value as Color).copy(live.skyTop);
    (material.uniforms.bottomColor!.value as Color).copy(live.skyBottom);
  });

  return (
    <mesh material={material} renderOrder={-2} frustumCulled={false}>
      <sphereGeometry args={[220, 32, 16]} />
    </mesh>
  );
}

const STAR_COUNT = 700;

/** Own point-cloud stars (drei's <Stars> has no opacity control); opacity follows `starsOpacity`. */
export function NightStars() {
  const live = useLiveTheme();
  const ref = useRef<Points>(null);
  const material = useRef<PointsMaterial>(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(STAR_COUNT * 3);
    // Deterministic pseudo-random so SSR-free client renders are stable across hot reloads.
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = rand();
      const v = 0.08 + rand() * 0.92; // upper hemisphere only
      const theta = 2 * Math.PI * u;
      const y = v;
      const r = Math.sqrt(1 - y * y);
      positions[i * 3] = Math.cos(theta) * r * 200;
      positions[i * 3 + 1] = y * 200;
      positions[i * 3 + 2] = Math.sin(theta) * r * 200;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    return g;
  }, []);

  useFrame(() => {
    if (material.current) material.current.opacity = live.starsOpacity;
    if (ref.current) ref.current.visible = live.starsOpacity > 0.01;
  });

  return (
    <points ref={ref} geometry={geometry} renderOrder={-1} frustumCulled={false}>
      <pointsMaterial
        ref={material}
        color="white"
        size={1.6}
        sizeAttenuation={false}
        transparent
        opacity={0}
        depthWrite={false}
        fog={false}
      />
    </points>
  );
}
