/** Robot asset constants (pure). A model swap should only need changes in this file. */

/** Bump `v` whenever `public/models/robot.glb` changes (`pnpm run models:optimize`). */
export const ROBOT_MODEL_URL = "/models/robot.glb?v=e92e95a4";

/** Model is ~4.8 units tall in the file; 0.38 gives a ~1.8 m guide. */
export const ROBOT_SCALE = 0.38;

export const ROBOT_HEAD_BONE = "Head";
export const ROBOT_NECK_BONE = "Neck";

export type LogicalClip = "idle" | "wave" | "walk" | "run" | "point" | "talk" | "fidget";

/** Logical clip -> RobotExpressive clip name (verified with gltf-transform inspect, tag r187). */
export const CLIP_MAP: Record<LogicalClip, string> = {
  idle: "Idle",
  wave: "Wave",
  walk: "Walking",
  run: "Running",
  point: "ThumbsUp", // closest gesture: the model has no pointing clip
  talk: "Idle", // plus the procedural head bob
  fidget: "Yes",
};

/**
 * World speed (m/s) at which the clip's planted foot doesn't slide at timeScale 1, measured from the
 * foot bone's stance-phase motion at ROBOT_SCALE (walk ~1.15, run ~2.3).
 */
export const CLIP_NATIVE_SPEED = { walk: 1.15, run: 2.3 } as const;
export const TIMESCALE_MIN = 0.6;
export const TIMESCALE_MAX = 1.8;
