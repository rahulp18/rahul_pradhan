"use client";

import { Canvas } from "@react-three/fiber";
import { ACESFilmicToneMapping } from "three";
import { HOME_CAMERA } from "./stations";
import { Scene } from "./scene";

/** The R3F canvas. Imported lazily (ssr: false) by TourExperience. */
export function TourCanvas() {
  return (
    <Canvas
      // "percentage" = PCFShadowMap, which in three 0.187 is the soft-filtered map
      // (PCFSoftShadowMap was removed and now logs a warning).
      shadows="percentage"
      dpr={[1, 2]}
      frameloop="always"
      camera={{
        position: [...HOME_CAMERA.position],
        fov: 45,
        near: 0.1,
        far: 500,
      }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping }}
      aria-hidden
    >
      <Scene />
    </Canvas>
  );
}

export default TourCanvas;
