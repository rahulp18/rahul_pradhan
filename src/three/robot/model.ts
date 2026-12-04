/** Robot asset constants (pure). A model swap should only need changes in this file. */

/** Bump `v` whenever `public/models/guide.glb` changes (`pnpm run models:optimize`). */
export const ROBOT_MODEL_URL = "/models/guide.glb?v=df0622ad";

/** Mixamo's Y Bot stands 1.805 m in the file; 0.99 gives a ~1.79 m guide. */
export const ROBOT_SCALE = 0.99;

// Mixamo names its bones `mixamorig:Head`; three's GLTFLoader strips the colon when it sanitizes
// node names, so these are what `findBone` actually sees at runtime.
export const ROBOT_HEAD_BONE = "mixamorigHead";
export const ROBOT_NECK_BONE = "mixamorigNeck";

export type LogicalClip = "idle" | "wave" | "walk" | "run" | "point" | "talk" | "fidget";

/**
 * Logical clip -> clip name in `public/models/guide.glb`.
 *
 * `scripts/build-guide-model.mjs` merges one Mixamo file per clip and names each animation after
 * its logical clip, so this map is mostly an identity. `fidget` is the exception: the resting pose
 * is already the "Look Around" idle variant, and `canGesture()` returns false for any clip that
 * resolves to the idle clip, which stops the brain scheduling an idle break that would replay the
 * idle itself.
 */
export const CLIP_MAP: Record<LogicalClip, string> = {
  idle: "idle",
  wave: "wave",
  walk: "walk",
  run: "run",
  point: "point",
  talk: "talk",
  fidget: "idle",
};

/**
 * World speed (m/s) at which the clip's planted foot doesn't slide at timeScale 1.
 *
 * Both clips arrived from Mixamo with root motion, so this is measured exactly: the hips travel
 * 1.93 m/s (walk) and 5.46 m/s (run) at scale 1, scaled by ROBOT_SCALE. The build script strips
 * that root motion, since the mover drives world position from its own path plan.
 *
 * At the project's 1.4 m/s walk and 4.6 m/s run cap these give timeScales of 0.73 and 0.85, both
 * inside TIMESCALE_MIN/MAX below, so neither gait is clamped into a foot-slide.
 */
export const CLIP_NATIVE_SPEED = { walk: 1.91, run: 5.41 } as const;
export const TIMESCALE_MIN = 0.6;
export const TIMESCALE_MAX = 2;
