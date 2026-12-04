"use client";

import { useMemo } from "react";
import { Html, Line } from "@react-three/drei";
import { STATION_ORDER, selectGuideMode, selectPanelStation, useTourStore } from "@/store/tour-store";
import { TRACK_RADIUS, getStandPoint } from "./path";
import { labelPortal } from "../label-portal";

type P3 = [number, number, number];

/** Dev-only (`?debug`): inner track, stand points, current path and the guide state. Tree-shaken from production. */
export function RobotDebug() {
  const walk = useTourStore((s) => s.walk);
  const mode = useTourStore(selectGuideMode);
  const panelStation = useTourStore(selectPanelStation);
  const circle = useMemo<P3[]>(
    () =>
      Array.from({ length: 97 }, (_, i) => {
        const a = (i / 96) * Math.PI * 2;
        return [TRACK_RADIUS * Math.sin(a), 0.03, -TRACK_RADIUS * Math.cos(a)];
      }),
    [],
  );
  const stands = useMemo(() => STATION_ORDER.map((id) => getStandPoint(id)), []);

  return (
    <>
      <Line points={circle} color="#38bdf8" lineWidth={1} transparent opacity={0.5} />
      {stands.map((p, i) => (
        <Line
          key={STATION_ORDER[i]}
          points={[
            [p[0], 0.03, p[2]],
            [p[0], 1.2, p[2]],
          ]}
          color="#f472b6"
          lineWidth={1}
        />
      ))}
      {walk ? (
        <Line points={walk.points.map((p): P3 => [p[0], 0.06, p[2]])} color="#facc15" lineWidth={2} />
      ) : null}
      <Html portal={labelPortal as React.RefObject<HTMLElement>} fullscreen style={{ pointerEvents: "none" }}>
        <div className="absolute bottom-24 left-4 rounded bg-black/70 px-2 py-1 font-mono text-xs text-white">
          guide: {mode} | panel: {panelStation ?? "none"}
        </div>
      </Html>
    </>
  );
}
