"use client";

import { createContext, useContext } from "react";
import { Color, MathUtils, Vector3 } from "three";
import { getSceneConfig, type SceneConfig } from "@/theme/scene";
import type { Phase } from "@/theme/phases";
import { getSnapshot } from "@/theme/store";

/**
 * Live, smoothly-interpolated scene values. One mutable object per canvas; components read it
 * inside their own `useFrame` (no React state, no per-frame allocation).
 *
 * The phase is read with the theme store's `getSnapshot()` (outside React) because R3F's
 * reconciler does not forward React context from outside <Canvas>, so `usePortfolioTheme()`
 * cannot be relied on in here.
 */
export type LiveTheme = {
  skyTop: Color;
  skyBottom: Color;
  fogColor: Color;
  fogNear: number;
  fogFar: number;
  sunColor: Color;
  sunIntensity: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  /** Unit vector toward the sun, derived from elevation/azimuth each frame. */
  sunDirection: Vector3;
  ambientColor: Color;
  ambientIntensity: number;
  groundColor: Color;
  exposure: number;
  starsOpacity: number;
};

type TargetTheme = {
  skyTop: Color;
  skyBottom: Color;
  fogColor: Color;
  sunColor: Color;
  ambientColor: Color;
  groundColor: Color;
  config: SceneConfig;
};

const targetCache = new Map<Phase, TargetTheme>();

function targetFor(phase: Phase): TargetTheme {
  let t = targetCache.get(phase);
  if (!t) {
    const config = getSceneConfig(phase);
    t = {
      skyTop: new Color(config.skyTop),
      skyBottom: new Color(config.skyBottom),
      fogColor: new Color(config.fogColor),
      sunColor: new Color(config.sunColor),
      ambientColor: new Color(config.ambientColor),
      groundColor: new Color(config.groundColor),
      config,
    };
    targetCache.set(phase, t);
  }
  return t;
}

export function createLiveTheme(phase: Phase): LiveTheme {
  const t = targetFor(phase);
  const c = t.config;
  const live: LiveTheme = {
    skyTop: t.skyTop.clone(),
    skyBottom: t.skyBottom.clone(),
    fogColor: t.fogColor.clone(),
    fogNear: c.fogNear,
    fogFar: c.fogFar,
    sunColor: t.sunColor.clone(),
    sunIntensity: c.sunIntensity,
    sunElevationDeg: c.sunElevationDeg,
    sunAzimuthDeg: c.sunAzimuthDeg,
    sunDirection: new Vector3(),
    ambientColor: t.ambientColor.clone(),
    ambientIntensity: c.ambientIntensity,
    groundColor: t.groundColor.clone(),
    exposure: c.exposure,
    starsOpacity: c.starsOpacity,
  };
  updateSunDirection(live);
  return live;
}

function updateSunDirection(live: LiveTheme): void {
  const el = MathUtils.degToRad(live.sunElevationDeg);
  const az = MathUtils.degToRad(live.sunAzimuthDeg);
  // Azimuth is compass-style: 0 = north (-z), 90 = east (+x).
  live.sunDirection.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}

/** ~4 => settles in about 1.2s. */
const LAMBDA = 4;

/** Moves `live` toward the current phase's preset. Call once per frame. */
export function stepLiveTheme(live: LiveTheme, dt: number): void {
  const t = targetFor(getSnapshot().phase);
  const c = t.config;
  const k = 1 - Math.exp(-LAMBDA * dt);
  live.skyTop.lerp(t.skyTop, k);
  live.skyBottom.lerp(t.skyBottom, k);
  live.fogColor.lerp(t.fogColor, k);
  live.sunColor.lerp(t.sunColor, k);
  live.ambientColor.lerp(t.ambientColor, k);
  live.groundColor.lerp(t.groundColor, k);
  live.fogNear = MathUtils.damp(live.fogNear, c.fogNear, LAMBDA, dt);
  live.fogFar = MathUtils.damp(live.fogFar, c.fogFar, LAMBDA, dt);
  live.sunIntensity = MathUtils.damp(live.sunIntensity, c.sunIntensity, LAMBDA, dt);
  live.sunElevationDeg = MathUtils.damp(live.sunElevationDeg, c.sunElevationDeg, LAMBDA, dt);
  live.sunAzimuthDeg = MathUtils.damp(live.sunAzimuthDeg, c.sunAzimuthDeg, LAMBDA, dt);
  live.ambientIntensity = MathUtils.damp(live.ambientIntensity, c.ambientIntensity, LAMBDA, dt);
  live.exposure = MathUtils.damp(live.exposure, c.exposure, LAMBDA, dt);
  live.starsOpacity = MathUtils.damp(live.starsOpacity, c.starsOpacity, LAMBDA, dt);
  updateSunDirection(live);
}

export const LiveThemeContext = createContext<LiveTheme | null>(null);

export function useLiveTheme(): LiveTheme {
  const live = useContext(LiveThemeContext);
  if (!live) throw new Error("useLiveTheme must be used inside <Scene>");
  return live;
}
