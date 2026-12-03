import { CLIP_MAP, type LogicalClip } from "./model";

export type ResolvedClips = {
  clips: Record<LogicalClip, string | null>;
  missing: LogicalClip[];
  /** false when a required clip (idle, walk) is missing: the model counts as failed. */
  ok: boolean;
};

const ALL: LogicalClip[] = ["idle", "wave", "walk", "run", "point", "talk", "fidget"];

/** Fallback chain per clip (first available wins). */
const FALLBACKS: Record<LogicalClip, LogicalClip[]> = {
  idle: [],
  walk: [],
  run: ["walk"],
  wave: ["idle"],
  point: ["wave", "idle"],
  talk: ["idle"],
  fidget: ["idle"],
};

/** Maps logical clips to the model's clip names with fallbacks (run->walk, point->wave->idle, talk->idle). */
export function resolveClips(available: string[], map: Record<LogicalClip, string> = CLIP_MAP): ResolvedClips {
  const has = new Set(available);
  const direct = {} as Record<LogicalClip, string | null>;
  for (const c of ALL) direct[c] = has.has(map[c]) ? map[c] : null;

  const clips = { ...direct };
  const missing: LogicalClip[] = [];
  for (const c of ALL) {
    if (clips[c]) continue;
    missing.push(c);
    for (const fb of FALLBACKS[c]) {
      // Fallbacks resolve through the chain of the fallback clip too (point -> wave -> idle).
      const name = direct[fb] ?? clips[fb];
      if (name) {
        clips[c] = name;
        break;
      }
    }
  }
  return { clips, missing, ok: Boolean(direct.idle && direct.walk) };
}
