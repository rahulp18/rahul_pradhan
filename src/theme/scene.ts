import type { Phase } from "./phases";

/**
 * Plain-data 3D scene presets per phase. No 3D-library import on purpose.
 *
 * Every colour below was generated from OKLCH (hue, then a chosen perceptual lightness) and
 * written out as hex, so the five phases differ in hue and in sun angle without accidentally
 * differing in brightness. Each phase shares its hue family with the matching `--phase-accent`
 * token in `globals.css` - rose dawn, indigo morning, azure afternoon, magenta evening, deep
 * indigo night - so the 3D world and the 2D chrome never disagree about what time it is.
 * Dawn and dusk are allowed their warm cast: a sunrise rendered in the same blue as noon is
 * the single biggest reason a time-of-day scene stops reading as a time of day.
 * Phase 8 consumes this for sky/sun/fog/light; Phase 11 consumes `bloomIntensity`.
 *
 * `ambientIntensity` is deliberately low in every phase. Ambient light is flat: it reaches every
 * surface equally and so removes exactly the contrast a luxury interior is read from. The fill it
 * used to provide now comes from the environment map (`three/environment/env-map.tsx`), which
 * arrives with direction and colour, so raising these again will wash the navy back out to milk.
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
    skyTop: "#2a1a40",
    skyBottom: "#aa5995",
    fogColor: "#5b3a5c",
    fogNear: 12,
    fogFar: 60,
    sunColor: "#ecaed7",
    sunIntensity: 1.5,
    sunElevationDeg: 8,
    sunAzimuthDeg: 95,
    ambientColor: "#86628f",
    ambientIntensity: 0.26,
    groundColor: "#292237",
    exposure: 0.92,
    starsOpacity: 0.3,
    bloomIntensity: 0.12,
  },
  morning: {
    skyTop: "#003b7f",
    skyBottom: "#78bae3",
    fogColor: "#5e8cac",
    fogNear: 18,
    fogFar: 90,
    sunColor: "#daebf7",
    sunIntensity: 2.3,
    sunElevationDeg: 35,
    sunAzimuthDeg: 120,
    ambientColor: "#95bdda",
    ambientIntensity: 0.3,
    groundColor: "#202e47",
    exposure: 0.95,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  afternoon: {
    skyTop: "#005e9d",
    skyBottom: "#95d7e7",
    fogColor: "#7aaebf",
    fogNear: 22,
    fogFar: 110,
    sunColor: "#ebf8fc",
    sunIntensity: 2.9,
    sunElevationDeg: 70,
    sunAzimuthDeg: 180,
    ambientColor: "#bbdfe8",
    ambientIntensity: 0.34,
    groundColor: "#253749",
    exposure: 0.98,
    starsOpacity: 0,
    bloomIntensity: 0,
  },
  evening: {
    skyTop: "#231649",
    skyBottom: "#9d53b3",
    fogColor: "#482f62",
    fogNear: 10,
    fogFar: 55,
    sunColor: "#d489e5",
    sunIntensity: 1.7,
    sunElevationDeg: 6,
    sunAzimuthDeg: 265,
    ambientColor: "#78579b",
    ambientIntensity: 0.26,
    groundColor: "#221838",
    exposure: 0.88,
    starsOpacity: 0.45,
    bloomIntensity: 0.2,
  },
  night: {
    skyTop: "#01030b",
    skyBottom: "#0a1936",
    fogColor: "#030715",
    fogNear: 8,
    fogFar: 45,
    sunColor: "#98b1e5",
    sunIntensity: 0.6,
    sunElevationDeg: 40,
    sunAzimuthDeg: 300,
    ambientColor: "#223876",
    ambientIntensity: 0.28,
    groundColor: "#0d172f",
    exposure: 0.92,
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
