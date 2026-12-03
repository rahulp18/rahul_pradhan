import type { Phase } from "./phases";

/**
 * Plain-data 3D scene presets per phase. No 3D-library import on purpose.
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
    skyTop: "#6f7fb8",
    skyBottom: "#ffc1a1",
    fogColor: "#f4b9a6",
    fogNear: 12,
    fogFar: 60,
    sunColor: "#ffb48a",
    sunIntensity: 1.6,
    sunElevationDeg: 8,
    sunAzimuthDeg: 95,
    ambientColor: "#ffd9cc",
    ambientIntensity: 0.55,
    groundColor: "#b99a92",
    exposure: 0.95,
    starsOpacity: 0.15,
    bloomIntensity: 0,
  },
  morning: {
    skyTop: "#4d9be6",
    skyBottom: "#cfe8ff",
    fogColor: "#d6e9fa",
    fogNear: 18,
    fogFar: 90,
    sunColor: "#fff4dc",
    sunIntensity: 2.4,
    sunElevationDeg: 35,
    sunAzimuthDeg: 120,
    ambientColor: "#dcecff",
    ambientIntensity: 0.8,
    groundColor: "#a9b7a0",
    exposure: 1.05,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  afternoon: {
    skyTop: "#2f86d6",
    skyBottom: "#bfdcf5",
    fogColor: "#cfe3f3",
    fogNear: 22,
    fogFar: 110,
    sunColor: "#fffaf0",
    sunIntensity: 3,
    sunElevationDeg: 70,
    sunAzimuthDeg: 180,
    ambientColor: "#eef4fa",
    ambientIntensity: 0.9,
    groundColor: "#b4b8a8",
    exposure: 1.1,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  evening: {
    skyTop: "#3b2f7a",
    skyBottom: "#ff8a4c",
    fogColor: "#8a5a7a",
    fogNear: 10,
    fogFar: 55,
    sunColor: "#ff8f3d",
    sunIntensity: 1.8,
    sunElevationDeg: 6,
    sunAzimuthDeg: 265,
    ambientColor: "#8c6fb0",
    ambientIntensity: 0.45,
    groundColor: "#4a3a56",
    exposure: 0.9,
    starsOpacity: 0.35,
    bloomIntensity: 0.15,
  },
  night: {
    skyTop: "#050818",
    skyBottom: "#16224a",
    fogColor: "#0b1230",
    fogNear: 8,
    fogFar: 45,
    sunColor: "#9bb7ff",
    sunIntensity: 0.6,
    sunElevationDeg: 40,
    sunAzimuthDeg: 300,
    ambientColor: "#2b3a78",
    ambientIntensity: 0.3,
    groundColor: "#10172e",
    exposure: 0.8,
    starsOpacity: 1,
    bloomIntensity: 0.35,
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
