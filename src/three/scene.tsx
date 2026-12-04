"use client";

import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stats } from "@react-three/drei";
import { useTourStore } from "@/store/tour-store";
import { getSnapshot } from "@/theme/store";
import { CameraRig } from "./camera-rig";
import { EnvironmentMap } from "./environment/env-map";
import { Lights } from "./environment/lights";
import { NightStars, SkyDome } from "./environment/sky";
import { Mansion } from "./mansion/mansion";
import { RobotDebug } from "./robot/robot-debug";
import { RobotGuide } from "./robot/robot-guide";
import { Stations } from "./stations/stations";
import { createLiveTheme, LiveThemeContext, stepLiveTheme, type LiveTheme } from "./use-scene-theme";

/** Must be mounted first: its frame callback runs before the consumers that read `live`. */
function ThemeDriver({ live }: { live: LiveTheme }) {
  useFrame((_, dt) => stepLiveTheme(live, Math.min(dt, 0.1)));
  return null;
}

/** Flags the store ready once two frames have actually rendered. */
function ReadySignal() {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current > 2) return;
    frames.current += 1;
    if (frames.current === 2) useTourStore.getState().setReady();
  });
  return null;
}

/** Dev-only `?debug` FPS panel, read client-side (the canvas never renders on the server) so `/` stays static. */
function DebugStats() {
  if (!new URLSearchParams(window.location.search).has("debug")) return null;
  return (
    <>
      <Stats />
      <RobotDebug />
    </>
  );
}

export function Scene() {
  const live = useMemo(() => createLiveTheme(getSnapshot().phase), []);
  return (
    <LiveThemeContext.Provider value={live}>
      <ThemeDriver live={live} />
      <Suspense fallback={null}>
        <SkyDome />
        <NightStars />
        <Lights />
        {/* Reflections for every metallic/glossy surface. Must be inside the theme provider. */}
        <EnvironmentMap />
        <Mansion />
        <Stations />
      </Suspense>
      <RobotGuide />
      <CameraRig />
      <ReadySignal />
      {process.env.NODE_ENV === "development" ? <DebugStats /> : null}
    </LiveThemeContext.Provider>
  );
}
