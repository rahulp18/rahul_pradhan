/** Head-look math (pure). Angles in radians; the robot root faces +z, +x is its left. */

export const YAW_LIMIT = (55 * Math.PI) / 180;
export const PITCH_MIN = (-20 * Math.PI) / 180;
export const PITCH_MAX = (25 * Math.PI) / 180;
/** Beyond this yaw the camera is "behind" the robot: the look weight fades to 0. */
export const BEHIND_START = (95 * Math.PI) / 180;
export const BEHIND_END = (125 * Math.PI) / 180;

export type Look = { yaw: number; pitch: number; weight: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Direction from head to camera, expressed in the robot root frame (x,y,z) -> clamped yaw/pitch and a
 * weight that fades to 0 as the camera goes behind the robot (so the head faces forward instead of snapping).
 */
export function computeLook(x: number, y: number, z: number, out: Look): Look {
  const rawYaw = Math.atan2(x, z);
  const horizontal = Math.hypot(x, z);
  const rawPitch = Math.atan2(y, horizontal);
  const abs = Math.abs(rawYaw);
  const behind = clamp((abs - BEHIND_START) / (BEHIND_END - BEHIND_START), 0, 1);
  out.yaw = clamp(rawYaw, -YAW_LIMIT, YAW_LIMIT);
  out.pitch = clamp(rawPitch, PITCH_MIN, PITCH_MAX);
  out.weight = 1 - behind;
  return out;
}

export type LookMode = "idle" | "greeting" | "walking" | "arriving" | "talking" | "asking";

/** Target blend weight per guide mode. */
export function lookWeightFor(mode: LookMode): number {
  switch (mode) {
    case "walking":
      return 0.4;
    case "greeting":
      return 0.6;
    case "idle":
    case "arriving":
    case "talking":
    case "asking":
      return 1;
    default: {
      const unreachable: never = mode;
      return unreachable;
    }
  }
}

/** Frame-rate independent smoothing factor. */
export function smoothFactor(k: number, dt: number): number {
  return 1 - Math.exp(-k * dt);
}
