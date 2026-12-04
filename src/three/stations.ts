import { STATION_ORDER, type StationId } from "@/store/tour-logic";

/** Pure data (no `three` import) so Phase 9 (robot walking) and Phase 10 (panels) can reuse it. */

export type Vec3 = readonly [number, number, number];

export type StationDef = {
  id: StationId;
  label: string;
  position: Vec3;
  /** Point the camera looks at (a bit above the pedestal, shifted to leave room for a panel). */
  lookAt: Vec3;
  /** Camera position relative to `position`. */
  cameraOffset: Vec3;
  /** Index used to derive the station's ring tint. */
  accentIndex: number;
  /** Yaw (radians) so the station faces the arc center. */
  facingY: number;
};

export const ARC_RADIUS = 9;
export const ARC_SPAN_DEG = 160;
/** Where the robot will spawn (Phase 9). */
export const HOME_POINT: Vec3 = [0, 0, 0];

const LABELS: Record<StationId, string> = {
  about: "About",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  skills: "Skills",
  contact: "Contact",
};

const CAMERA_DISTANCE = 8.6;
const CAMERA_HEIGHT = 3.0;
const SIDE_SHIFT = 2.8;

function buildStation(id: StationId, index: number): StationDef {
  const count = STATION_ORDER.length;
  const span = (ARC_SPAN_DEG * Math.PI) / 180;
  // θ runs -span/2 (About, left) to +span/2 (Contact, right), measured from straight behind home (-z).
  const theta = -span / 2 + (span * index) / (count - 1);
  const x = ARC_RADIUS * Math.sin(theta);
  const z = -ARC_RADIUS * Math.cos(theta);
  // Unit vector from the station toward the center, and its sideways (screen-right) perpendicular.
  const inX = -Math.sin(theta);
  const inZ = Math.cos(theta);
  const rightX = inZ;
  const rightZ = -inX;
  return {
    id,
    label: LABELS[id],
    position: [x, 0, z],
    // Station sits left of frame center: leaves room on the right for the robot / Phase 10 panel.
    lookAt: [x + rightX * 1.6, 1.2, z + rightZ * 1.6],
    cameraOffset: [
      inX * CAMERA_DISTANCE + rightX * SIDE_SHIFT,
      CAMERA_HEIGHT,
      inZ * CAMERA_DISTANCE + rightZ * SIDE_SHIFT,
    ],
    accentIndex: index,
    facingY: Math.atan2(inX, inZ),
  };
}

export const STATIONS: Record<StationId, StationDef> = Object.fromEntries(
  STATION_ORDER.map((id, i) => [id, buildStation(id, i)]),
) as Record<StationId, StationDef>;

export type CameraPose = { position: Vec3; lookAt: Vec3 };

/**
 * Overview pose: standing in the entrance foyer, inside the glass and below the ceiling, looking
 * across the atrium at the gallery. It has to sit under `CEILING_HEIGHT` and inside `GLASS_RADIUS`
 * (see `mansion/layout.ts`), or the shot is taken from above the roof.
 */
export const HOME_CAMERA: CameraPose = {
  position: [0, 4.5, 12.8],
  lookAt: [0, 1.1, -2.6],
};

export function getStationCameraPose(id: StationId): CameraPose {
  const s = STATIONS[id];
  return {
    position: [
      s.position[0] + s.cameraOffset[0],
      s.position[1] + s.cameraOffset[1],
      s.position[2] + s.cameraOffset[2],
    ],
    lookAt: s.lookAt,
  };
}

export function getCameraPose(id: StationId | null): CameraPose {
  return id === null ? HOME_CAMERA : getStationCameraPose(id);
}
