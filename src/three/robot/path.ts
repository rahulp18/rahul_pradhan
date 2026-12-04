/**
 * Walking paths (pure, no `three`). The robot walks on an inner circular track (radius 6.4) inside the
 * pedestal arc (radius 9), so it can never walk through a pedestal. Y is always 0.
 */
import type { StationId } from "@/store/tour-logic";
import { ARC_RADIUS, HOME_CAMERA, HOME_POINT, STATIONS, getStationCameraPose, type Vec3 } from "../stations";

export const TRACK_RADIUS = 6.4;
export const ARC_SAMPLE_STEP = 0.5;
/**
 * Where the guide stands at a station: inside the alcove, not out on the ring corridor.
 *
 * `STAND_RADIUS` puts it in the room (the alcove runs 7.3 to 12.4) and 3.9 m in front of the
 * feature wall, so the camera can come in close enough for the room to fill the frame without the
 * guide crowding the lens. `STAND_SHIFT` is the lateral offset at that radius, which works out to
 * 7.2 degrees — comfortably inside the alcove's 12.85 degree half-width, so the radial leg of the
 * walk passes between the divider fins rather than through one. (The old 1.5 m at track radius was
 * 13.43 degrees, which overhung the fin line; it was only safe because the guide stopped short of
 * the threshold.)
 */
export const STAND_RADIUS = 8;
export const STAND_SHIFT = 1;
/** Starts on the track (within this of TRACK_RADIUS) walk the arc; deeper inside, a straight line. */
const ON_TRACK_TOLERANCE = 0.3;

export type Target = "home" | StationId;

export const WALK_SPEED = 1.4;
export const WALK_MAX_LENGTH = 5;
export const MAX_TRAVEL_SECONDS = 3.2;
/** Run native speed (2.3) x max timeScale (2.0) = 4.6 m/s: the cap that keeps the run clip believable. */
export const MAX_RUN_SPEED = 4.6;
/**
 * Floor for a camera move. There is deliberately NO upper clamp: `planWalk` already bounds
 * `plan.duration` (travel is capped by MAX_TRAVEL_SECONDS / MAX_RUN_SPEED, plus ramp and turn),
 * and any cap below that true maximum desynchronises the camera from the robot on the longest
 * move (About <-> Contact, ~17.9 m on the track, ~4.6 s). Matching exactly is sync by construction.
 */
export const MIN_CAMERA_SECONDS = 1.4;
/** Acceleration / deceleration time at each end of a walk (trapezoid velocity profile). */
export const RAMP_SECONDS = 0.35;
export const TURN_IN_PLACE_THRESHOLD = (100 * Math.PI) / 180;
export const TURN_IN_PLACE_SECONDS = 0.4;

export type Point = { x: number; z: number };

const angleOf = (x: number, z: number) => Math.atan2(x, -z); // 0 = straight behind home (-z), + = toward +x

function trackPoint(theta: number): Vec3 {
  return [TRACK_RADIUS * Math.sin(theta), 0, -TRACK_RADIUS * Math.cos(theta)];
}

export function shortestAngle(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Station pedestal angle on the arc. */
export function stationAngle(id: StationId): number {
  const [x, , z] = STATIONS[id].position;
  return angleOf(x, z);
}

export function getStandPoint(id: StationId): Vec3 {
  const theta = stationAngle(id) + STAND_SHIFT / STAND_RADIUS;
  return [STAND_RADIUS * Math.sin(theta), 0, -STAND_RADIUS * Math.cos(theta)];
}

/** Yaw (0 = facing +z, toward the home camera) for the robot standing at a station. */
export function getStandFacing(id: StationId): number {
  const stand = getStandPoint(id);
  const cam = getStationCameraPose(id).position;
  const ped = STATIONS[id].position;
  const yawCam = Math.atan2(cam[0] - stand[0], cam[2] - stand[2]);
  const yawPed = Math.atan2(ped[0] - stand[0], ped[2] - stand[2]);
  const toward = Math.max(-0.35, Math.min(0.35, shortestAngle(yawCam, yawPed) * 0.4)); // +-20 degrees max
  return yawCam + toward;
}

export function getHomeFacing(): number {
  return Math.atan2(HOME_CAMERA.position[0] - HOME_POINT[0], HOME_CAMERA.position[2] - HOME_POINT[2]);
}

export function endPoint(to: Target): Vec3 {
  return to === "home" ? HOME_POINT : getStandPoint(to);
}

export function endFacing(to: Target): number {
  return to === "home" ? getHomeFacing() : getStandFacing(to);
}

/**
 * Path from the robot's current position to a target.
 * - Start inside the track (home, a radial segment, the middle of a walk): a straight line, which
 *   stays inside the track circle and so clear of every pedestal.
 * - Start on the track: along the track arc (shortest direction), sampled every ~0.5 m.
 * - To home: straight back to the origin.
 */
export function planPath(from: Vec3, to: Target): Vec3[] {
  const end = endPoint(to);
  const r = Math.hypot(from[0], from[2]);
  if (to === "home" || r < TRACK_RADIUS - ON_TRACK_TOLERANCE) {
    return dedupe(line(from, end));
  }
  const a0 = angleOf(from[0], from[2]);
  const a1 = angleOf(end[0], end[2]);
  const delta = shortestAngle(a0, a1);
  const arcLen = Math.abs(delta) * TRACK_RADIUS;
  const steps = Math.max(1, Math.ceil(arcLen / ARC_SAMPLE_STEP));
  const pts: Vec3[] = [[from[0], 0, from[2]]];
  for (let i = 0; i <= steps; i++) pts.push(trackPoint(a0 + (delta * i) / steps));
  pts.push([end[0], 0, end[2]]);
  return dedupe(pts);
}

/** Straight segment sampled every ~0.5 m (so paths are continuous at the same density as arcs). */
function line(a: Vec3, b: Vec3): Vec3[] {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const steps = Math.max(1, Math.ceil(len / ARC_SAMPLE_STEP));
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / steps, 0, a[2] + ((b[2] - a[2]) * i) / steps]);
  return pts;
}

function dedupe(pts: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[2] - last[2]) > 1e-4) out.push(p);
  }
  return out.length === 1 ? [out[0]!, out[0]!] : out;
}

export function pathLength(points: Vec3[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![2] - points[i - 1]![2]);
  }
  return len;
}

export type Travel = { clip: "walk" | "run"; speed: number; duration: number };

/** Walk at 1.4 m/s up to 5 m; longer paths run so travel takes <= 3.2 s (speed capped at MAX_RUN_SPEED). */
export function travelSpeed(length: number): Travel {
  if (length <= WALK_MAX_LENGTH) {
    return { clip: "walk", speed: WALK_SPEED, duration: length / WALK_SPEED };
  }
  const speed = Math.min(MAX_RUN_SPEED, Math.max(WALK_SPEED, length / MAX_TRAVEL_SECONDS));
  return { clip: "run", speed, duration: length / speed };
}

/**
 * Distance along the path at time t of a trapezoid (triangle when short) profile: accelerate for `ramp`,
 * cruise at `peak`, decelerate for `ramp`. Consistent when `length = peak * (total - ramp)`.
 */
export function distanceAt(length: number, peak: number, total: number, ramp: number, t: number): number {
  if (t <= 0) return 0;
  if (t >= total) return length;
  if (t < ramp) return (peak * t * t) / (2 * ramp);
  if (t > total - ramp) {
    const rem = total - t;
    return length - (peak * rem * rem) / (2 * ramp);
  }
  return (peak * ramp) / 2 + peak * (t - ramp);
}

/** Instantaneous speed factor (0..1) of the same profile, used to scale the clip's timeScale. */
export function speedFactorAt(total: number, ramp: number, t: number): number {
  if (t <= 0 || t >= total) return 0;
  if (t < ramp) return t / ramp;
  if (t > total - ramp) return (total - t) / ramp;
  return 1;
}

export type WalkPlan = {
  id: number;
  to: Target;
  points: Vec3[];
  length: number;
  clip: "walk" | "run";
  /** Nominal travel speed (walk/run) used to pick the clip and timeScale. */
  speed: number;
  /** Peak speed of the velocity profile (equals `speed` unless the path is very short). */
  peakSpeed: number;
  rampSeconds: number;
  /** Start heading change is large enough to turn in place first. */
  turnInPlace: boolean;
  turnSeconds: number;
  /** Time spent moving along the path (excludes the turn). */
  walkSeconds: number;
  /** Total time including the turn: the camera uses this. */
  duration: number;
};

let nextPlanId = 1;

/** Builds a complete plan. `heading` is the robot's current yaw (0 = +z). */
export function planWalk(from: Vec3, heading: number, to: Target): WalkPlan {
  const points = planPath(from, to);
  const length = pathLength(points);
  const travel = travelSpeed(length);
  const a = points[0]!;
  const b = points[1] ?? a;
  const first = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const turnInPlace = length > 0.05 && Math.abs(shortestAngle(heading, first)) > TURN_IN_PLACE_THRESHOLD;
  const turnSeconds = turnInPlace ? TURN_IN_PLACE_SECONDS : 0;
  const walkSeconds = Math.max(travel.duration + RAMP_SECONDS, 2 * RAMP_SECONDS + 0.05);
  // Short paths: shrink the ramps and recompute the peak so the profile still sums to the path length.
  const rampSeconds = Math.min(RAMP_SECONDS, walkSeconds / 2);
  const peakSpeed = length / Math.max(1e-6, walkSeconds - rampSeconds);
  return {
    id: nextPlanId++,
    to,
    points,
    length,
    clip: travel.clip,
    speed: travel.speed,
    peakSpeed,
    rampSeconds,
    turnInPlace,
    turnSeconds,
    walkSeconds,
    duration: turnSeconds + walkSeconds,
  };
}

/** Samples a polyline at distance `s` along it, writing into `out` (no allocation). */
export function samplePath(points: Vec3[], cumulative: number[], s: number, out: Point): void {
  const total = cumulative[cumulative.length - 1] ?? 0;
  const d = Math.max(0, Math.min(total, s));
  let i = 1;
  while (i < cumulative.length - 1 && cumulative[i]! < d) i++;
  const a = points[i - 1]!;
  const b = points[i] ?? a;
  const segStart = cumulative[i - 1] ?? 0;
  const segLen = (cumulative[i] ?? segStart) - segStart;
  const t = segLen > 1e-9 ? (d - segStart) / segLen : 1;
  out.x = a[0] + (b[0] - a[0]) * t;
  out.z = a[2] + (b[2] - a[2]) * t;
}

export function cumulativeDistances(points: Vec3[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    out.push(out[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![2] - points[i - 1]![2]));
  }
  return out;
}

/** Camera transition seconds for a walk: matches the robot, bounded. */
export function cameraDurationFor(plan: WalkPlan | null): number {
  if (!plan) return MIN_CAMERA_SECONDS;
  return Math.max(MIN_CAMERA_SECONDS, plan.duration);
}

export { ARC_RADIUS };
