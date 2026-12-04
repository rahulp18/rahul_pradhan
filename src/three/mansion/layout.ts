/**
 * Mansion geometry and room identity. Pure data: no React, no `three`, no DOM.
 *
 * The plan is a rotunda. Concentric radii, from the middle outward:
 *
 *   0 ............ atrium floor (HOME_POINT, where the guide waits)
 *   TRACK_RADIUS . ring corridor the robot walks (owned by `robot/path.ts`)
 *   ALCOVE_INNER . alcove threshold: the room floor and its divider fins start here
 *   ARC_RADIUS ... station anchor (owned by `stations.ts`); the room's feature wall
 *   ALCOVE_OUTER . the room's back wall
 *   GLASS_RADIUS . outer glass curtain wall
 *
 * Because every wall sits at or beyond `ALCOVE_INNER` and the robot never leaves the
 * ring corridor or a radial approach, walk paths are wall-safe by construction.
 */
import { STATION_ORDER, type StationId } from "@/store/tour-logic";
import { TRACK_RADIUS } from "../robot/path";
import { ARC_RADIUS, ARC_SPAN_DEG } from "../stations";

export { ARC_RADIUS, ARC_SPAN_DEG, TRACK_RADIUS };

/** Open atrium under the oculus. */
export const ATRIUM_RADIUS = 5.4;
/** Alcove threshold. Must stay clear of the corridor the robot walks. */
export const ALCOVE_INNER = 7.3;
/** Alcove back wall. */
export const ALCOVE_OUTER = 12.4;
/** Outer glass curtain wall. */
export const GLASS_RADIUS = 14.2;

export const WALL_HEIGHT = 6.2;
export const CEILING_HEIGHT = 6.5;
export const CEILING_THICKNESS = 0.28;
/** Open circle in the ceiling above the atrium: the sky and the sun come through here. */
export const OCULUS_RADIUS = 3.4;

/** Emissive strip inlaid along the ring corridor, and the cove light above it. */
export const CORRIDOR_STRIP_WIDTH = 0.07;
export const COVE_HEIGHT = 5.75;

/** Radial half-gap (radians) left between neighbouring alcoves, where the divider fins sit. */
export const ALCOVE_GAP_RAD = 0.055;

/**
 * Angle of a station on the arc, measured the same way as `stations.ts` and
 * `robot/path.ts`: 0 is straight behind the atrium (-z), positive turns toward +x.
 */
export function stationTheta(index: number, count: number = STATION_ORDER.length): number {
  const span = (ARC_SPAN_DEG * Math.PI) / 180;
  return -span / 2 + (span * index) / (count - 1);
}

/** Angular half-width of one alcove, so neighbours meet at the divider fins. */
export function alcoveHalfAngle(count: number = STATION_ORDER.length): number {
  const span = (ARC_SPAN_DEG * Math.PI) / 180;
  return span / (count - 1) / 2 - ALCOVE_GAP_RAD;
}

/** The feature each room is built around. One per station, so every room reads differently. */
export type RoomFeature = "niche" | "timeline" | "archive" | "plinths" | "workbench" | "garden";

export type RoomDef = {
  id: StationId;
  /** Room name shown in the 3D space. The HUD keeps the plain station label. */
  roomName: string;
  /** One line of flavour, used by the room's engraved sign. */
  tagline: string;
  feature: RoomFeature;
  /**
   * Hue in degrees for this room's accent, consumed as OKLCH (see `three/color.ts`), so a
   * room's hue changes without its brightness changing. The six sweep azure -> rose, the
   * same band the `--phase-accent` tokens use, so the 3D space and the 2D chrome read as
   * one palette while each room stays tellable apart.
   */
  hue: number;
  /** Centre angle of the alcove (radians). */
  theta: number;
};

const ROOM_META: Record<StationId, { roomName: string; tagline: string; feature: RoomFeature }> = {
  about: { roomName: "About Me", tagline: "Where the story starts", feature: "niche" },
  experience: { roomName: "Career Corridor", tagline: "The road so far", feature: "timeline" },
  education: { roomName: "The Archive", tagline: "Foundations and credentials", feature: "archive" },
  projects: { roomName: "Innovation Lab", tagline: "Things I have built", feature: "plinths" },
  skills: { roomName: "Engineering Workshop", tagline: "Tools of the trade", feature: "workbench" },
  contact: { roomName: "Rooftop Garden", tagline: "Let us talk", feature: "garden" },
};

/**
 * Azure -> rose sweep across the arc. The old 198-288 span put the six rooms 18 degrees apart,
 * close enough that the three middle rooms were the same blue; widening it to 125 degrees gives
 * each room its own colour while staying inside the site's accent band (205-330).
 */
const HUE_START = 200;
const HUE_END = 325;

function hueFor(index: number, count: number): number {
  return HUE_START + ((HUE_END - HUE_START) * index) / Math.max(1, count - 1);
}

export const ROOMS: Record<StationId, RoomDef> = Object.fromEntries(
  STATION_ORDER.map((id, i) => [
    id,
    { id, ...ROOM_META[id], hue: hueFor(i, STATION_ORDER.length), theta: stationTheta(i) },
  ]),
) as Record<StationId, RoomDef>;

export const ROOM_LIST: readonly RoomDef[] = STATION_ORDER.map((id) => ROOMS[id]);

/**
 * Angular half-extent of the whole gallery: the station arc plus the half-alcove that overhangs
 * each end station. The back wall and the cove light must cover exactly this, or the end rooms
 * stick out past the wall that is supposed to close them.
 */
export function galleryHalfAngle(count: number = STATION_ORDER.length): number {
  const span = (ARC_SPAN_DEG * Math.PI) / 180;
  return span / 2 + alcoveHalfAngle(count) + ALCOVE_GAP_RAD;
}

/** Entrance foyer: whatever the gallery does not enclose, centred on +z, is the way in. */
export const ENTRANCE_THETA = Math.PI;
export function entranceHalfAngle(count: number = STATION_ORDER.length): number {
  return Math.PI - galleryHalfAngle(count);
}

/** Cartesian point on a circle, using the same angle convention as the walk track. */
export function polar(radius: number, theta: number): readonly [number, number] {
  return [radius * Math.sin(theta), -radius * Math.cos(theta)];
}

/**
 * Angle conversions. This project measures angles as `0 = straight behind the atrium (-z)`,
 * positive turning toward `+x` (see `robot/path.ts`). Three's primitives use their own
 * conventions, so convert once, here, instead of guessing at each call site.
 *
 * `CylinderGeometry` places vertices at `(r*sin t, y, r*cos t)`; we need `(r*sin θ, y, -r*cos θ)`,
 * so `t = π - θ`. `RingGeometry` is built in XY as `(r*cos t, r*sin t)` and laid flat with
 * `rotation-x = -π/2`, which maps local `(x, y)` to world `(x, 0, -y)`, so `t = π/2 - θ`.
 * Both maps reverse orientation, which turns a centred span `[θ-h, θ+h]` into a start of
 * `map(θ) - h` with length `2h`.
 */
export function cylinderThetaStart(theta: number, halfAngle: number): number {
  return Math.PI - theta - halfAngle;
}

export function ringThetaStart(theta: number, halfAngle: number): number {
  return Math.PI / 2 - theta - halfAngle;
}
