"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { AmbientLight, DirectionalLight, Fog } from "three";
import { useLiveTheme } from "../use-scene-theme";

const SUN_DISTANCE = 40;

/**
 * Directional sun (shadow camera sized to the mansion footprint), ambient fill and fog, all driven
 * by the live theme.
 * Shadow cost: one 2048² PCF-soft map (cheapest soft option; Phase 11 may downgrade to 1024).
 */
export function Lights() {
  const live = useLiveTheme();
  const sun = useRef<DirectionalLight>(null);
  const ambient = useRef<AmbientLight>(null);
  const fog = useRef<Fog>(null);

  useFrame(({ gl }) => {
    const s = sun.current;
    if (s) {
      s.color.copy(live.sunColor);
      s.intensity = live.sunIntensity;
      s.position.copy(live.sunDirection).multiplyScalar(SUN_DISTANCE);
    }
    const a = ambient.current;
    if (a) {
      a.color.copy(live.ambientColor);
      a.intensity = live.ambientIntensity;
    }
    const f = fog.current;
    if (f) {
      f.color.copy(live.fogColor);
      f.near = live.fogNear;
      f.far = live.fogFar;
    }
    gl.toneMappingExposure = live.exposure;
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={[live.fogColor, live.fogNear, live.fogFar]} />
      <ambientLight ref={ambient} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
    </>
  );
}
