import type { Phase } from "./phases";

/**
 * Plain-data 3D scene presets per phase. No 3D-library import on purpose.
 *
 * All five phases sit in the electric-blue -> violet band so the mansion reads as one
 * futuristic palette at any hour; the phases differ in brightness, sun angle and accent
 * rather than in hue family. Keep them in step with the `--phase-*` tokens in `globals.css`.
 * Phase 8 consumes this for sky/sun/fog/light; Phase 11 consumes `bloomIntensity`.
 * Colors are hex strings (Three-compatible).
 */
export type SceneConfig = {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  /** 0-90 degrees above the horizon. */
  sunElevationDeg: number;
  /** 0-360 degrees, compass-style. */
  sunAzimuthDeg: number;
  ambientColor: string;
  ambientIntensity: number;
  groundColor: string;
  exposure: number;
  /** 0 by day, up at night. */
  starsOpacity: number;
  /** 0 for day phases, small at night. */
  bloomIntensity: number;
};

export const SCENE_CONFIG = {
  dawn: {
    skyTop: "#2a2d5c",
    skyBottom: "#6b5a9e",
    fogColor: "#4a4470",
    fogNear: 12,
    fogFar: 60,
    sunColor: "#b49aff",
    sunIntensity: 1.5,
    sunElevationDeg: 8,
    sunAzimuthDeg: 95,
    ambientColor: "#7a6fb8",
    ambientIntensity: 0.5,
    groundColor: "#2c3050",
    exposure: 0.95,
    starsOpacity: 0.3,
    bloomIntensity: 0.12,
  },
  morning: {
    skyTop: "#1e3a7a",
    skyBottom: "#7fb4ee",
    fogColor: "#5d84bb",
    fogNear: 18,
    fogFar: 90,
    sunColor: "#dbeaff",
    sunIntensity: 2.3,
    sunElevationDeg: 35,
    sunAzimuthDeg: 120,
    ambientColor: "#9cc0f0",
    ambientIntensity: 0.75,
    groundColor: "#2b3659",
    exposure: 1.05,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  afternoon: {
    skyTop: "#1a4fa0",
    skyBottom: "#9ed0f7",
    fogColor: "#79a8d8",
    fogNear: 22,
    fogFar: 110,
    sunColor: "#f0f8ff",
    sunIntensity: 2.9,
    sunElevationDeg: 70,
    sunAzimuthDeg: 180,
    ambientColor: "#cfe4fa",
    ambientIntensity: 0.88,
    groundColor: "#324063",
    exposure: 1.1,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  evening: {
    skyTop: "#241a52",
    skyBottom: "#8a4fb0",
    fogColor: "#4b2f6b",
    fogNear: 10,
    fogFar: 55,
    sunColor: "#c77dff",
    sunIntensity: 1.7,
    sunElevationDeg: 6,
    sunAzimuthDeg: 265,
    ambientColor: "#7a5bab",
    ambientIntensity: 0.55,
    groundColor: "#241d3e",
    exposure: 0.9,
    starsOpacity: 0.45,
    bloomIntensity: 0.2,
  },
  night: {
    skyTop: "#03060f",
    skyBottom: "#0d1a3d",
    fogColor: "#070d22",
    fogNear: 8,
    fogFar: 45,
    sunColor: "#8fb6ff",
    sunIntensity: 0.6,
    sunElevationDeg: 40,
    sunAzimuthDeg: 300,
    ambientColor: "#2b3a78",
    ambientIntensity: 0.65,
    groundColor: "#151d3a",
    exposure: 0.95,
    starsOpacity: 1,
    bloomIntensity: 0.4,
  },
} as const satisfies Record<Phase, SceneConfig>;

// Exhaustiveness: fails to compile if a phase is missing or an extra key exists.
type _AssertExhaustive = Phase extends keyof typeof SCENE_CONFIG
  ? keyof typeof SCENE_CONFIG extends Phase
    ? true
    : never
  : never;
export const _sceneConfigIsExhaustive: _AssertExhaustive = true;

export function getSceneConfig(phase: Phase): SceneConfig {
  return SCENE_CONFIG[phase];
}
