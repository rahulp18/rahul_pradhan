import { STATION_ORDER, type StationId } from "@/store/tour-logic";

/** Pure data (no `three` import) so Phase 9 (robot walking) and Phase 10 (panels) can reuse it. */

export type Vec3 = readonly [number, number, number];

export type StationDef = {
  id: StationId;
  label: string;
  position: Vec3;
  /** Point the camera looks at (a bit above the pedestal, shifted to leave room for a panel). */
  lookAt: Vec3;
  /**
   * The same point with no screen-right bias. Used when the station panel docks *below* the scene
   * rather than beside it (under 1024 px), where biasing the shot left only pushes the room off
   * the edge of a narrow frame instead of making room for anything.
   */
  lookAtCentered: Vec3;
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

/**
 * Station framing. Tuned together with the guide's stand point in `robot/path.ts`, because the two
 * are coupled: the camera cannot come closer to the room without the guide moving out of its way.
 *
 * The camera sits at radius 4.8 on the station's own angle and looks past the guide at the feature
 * wall (radius 10.5), 6.9 m away — where it used to watch from 10.8 m out in the atrium, off to
 * one side. The guide stands inside the alcove at radius 8.0, so it is in the room it is talking
 * about rather than out on the ring corridor in front of it.
 */
const CAMERA_DISTANCE = 4.2;
const CAMERA_HEIGHT = 2.5;
/** Look target pushed *past* the pedestal, onto the feature wall, so the room fills the shot. */
const LOOK_DEPTH = 1.5;
const LOOK_HEIGHT = 1.5;
/** Screen-right bias, dropped on narrow viewports where the panel docks below instead. */
const LOOK_SIDE = 1.6;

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
    // `-in` points outward, deeper into the alcove: the look target lands on the feature wall.
    // Shifted to screen-right so the guide frames left and the panel has the right of the shot.
    lookAt: [x - inX * LOOK_DEPTH + rightX * LOOK_SIDE, LOOK_HEIGHT, z - inZ * LOOK_DEPTH + rightZ * LOOK_SIDE],
    lookAtCentered: [x - inX * LOOK_DEPTH, LOOK_HEIGHT, z - inZ * LOOK_DEPTH],
    cameraOffset: [inX * CAMERA_DISTANCE, CAMERA_HEIGHT, inZ * CAMERA_DISTANCE],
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
 *
 * Nearly level on purpose (about 6 degrees down, against 12 before). Pitching down from head
 * height filled the bottom of the frame with empty atrium floor and pushed the rooms into a thin
 * band at the top; eye level gives the frame to the gallery and makes the guide read at a
 * believable size rather than a figure seen from a balcony.
 */
export const HOME_CAMERA: CameraPose = {
  position: [0, 3.2, 9.6],
  lookAt: [0, 1.95, -3.2],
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

/**
 * Camera pose for a station, or the overview (`null`).
 *
 * `sideBias` is how much of the screen-right look offset to apply: 1 when the station panel docks
 * beside the scene and the shot should leave room for it, 0 when it docks below and the room
 * should sit centred. The camera *position* never changes, so the robot's stand facing
 * (`path.ts`, which reads the position only) is unaffected.
 */
export function getCameraPose(id: StationId | null, sideBias = 1): CameraPose {
  if (id === null) return HOME_CAMERA;
  const pose = getStationCameraPose(id);
  if (sideBias >= 1) return pose;
  const { lookAt, lookAtCentered } = STATIONS[id];
  const t = Math.max(0, sideBias);
  return {
    position: pose.position,
    lookAt: [
      lookAtCentered[0] + (lookAt[0] - lookAtCentered[0]) * t,
      lookAtCentered[1] + (lookAt[1] - lookAtCentered[1]) * t,
      lookAtCentered[2] + (lookAt[2] - lookAtCentered[2]) * t,
    ],
  };
}
