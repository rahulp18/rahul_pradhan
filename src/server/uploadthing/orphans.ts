import "server-only";
import { db } from "@/db";
import { education, experience, profile, project, skill } from "@/db/schema";
import { utapi } from "./utapi";

/** Files younger than this are never orphans (uploads may still be in flight). */
export const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

export type StoredFile = {
  key: string;
  name: string;
  size: number;
  uploadedAt: number;
};

const PAGE = 500;

async function listAllFiles(): Promise<StoredFile[]> {
  const out: StoredFile[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { files, hasMore } = await utapi.listFiles({ limit: PAGE, offset });
    for (const f of files) {
      if (f.status === "Uploaded") {
        out.push({ key: f.key, name: f.name, size: f.size, uploadedAt: f.uploadedAt });
      }
    }
    if (!hasMore) break;
  }
  return out;
}

async function referencedKeys(): Promise<Set<string>> {
  const [p, ex, ed, pr, sk] = await Promise.all([
    db.select({ a: profile.avatarKey, r: profile.resumeKey }).from(profile),
    db.select({ k: experience.logoKey }).from(experience),
    db.select({ k: education.logoKey }).from(education),
    db
      .select({ k: project.coverKey, g: project.gallery })
      .from(project),
    db.select({ k: skill.iconKey }).from(skill),
  ]);
  const keys = new Set<string>();
  const add = (k: string | null | undefined) => {
    if (k) keys.add(k);
  };
  for (const r of p) {
    add(r.a);
    add(r.r);
  }
  for (const r of ex) add(r.k);
  for (const r of ed) add(r.k);
  for (const r of pr) {
    add(r.k);
    for (const g of r.g) add(g.key);
  }
  for (const r of sk) add(r.k);
  return keys;
}

/** Callers must `requireAdmin()` first. Recomputed on every call, never cached. */
export async function computeStorage(): Promise<{
  total: number;
  referenced: number;
  orphans: StoredFile[];
}> {
  const [files, keys] = await Promise.all([listAllFiles(), referencedKeys()]);
  const cutoff = Date.now() - ORPHAN_MIN_AGE_MS;
  const orphans = files.filter((f) => !keys.has(f.key) && f.uploadedAt < cutoff);
  return {
    total: files.length,
    referenced: files.filter((f) => keys.has(f.key)).length,
    orphans,
  };
}
