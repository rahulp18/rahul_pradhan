// Shared helpers for the project memory hooks. No dependencies; Node 18+.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MEMORY_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "memory");

export function readMem(relPath) {
  try {
    return readFileSync(join(MEMORY_DIR, relPath), "utf8");
  } catch {
    return "";
  }
}

const DEFAULT_CONFIG = {
  working: { softLimit: 20, hardLimit: 30 },
  semantic: { maxLines: 150 },
  procedural: { maxLines: 100 },
  episodic: { maxLinesPerFile: 30, loadLatest: 1 },
  load: { maxChars: 14000 },
};

export function loadConfig() {
  try {
    const cfg = JSON.parse(readMem("config.json"));
    return { ...DEFAULT_CONFIG, ...cfg };
  } catch {
    return DEFAULT_CONFIG;
  }
}

/** Number of memory entries (lines starting with "- ["). */
export function countEntries(text) {
  return text.split(/\r?\n/).filter((l) => /^\s*- \[/.test(l)).length;
}

export function latestEpisodes(n) {
  try {
    return readdirSync(join(MEMORY_DIR, "episodic"))
      .filter((f) => f.endsWith(".md"))
      .sort()
      .slice(-n)
      .map((f) => ({ name: f, text: readMem(join("episodic", f)) }));
  } catch {
    return [];
  }
}

/** Returns { working, semantic, procedural, warnings[], mustConsolidate } */
export function memoryStatus() {
  const cfg = loadConfig();
  const working = countEntries(readMem("working.md"));
  const semantic = countEntries(readMem("semantic.md"));
  const procedural = countEntries(readMem("procedural.md"));
  const warnings = [];
  let mustConsolidate = false;

  if (working >= cfg.working.hardLimit) {
    mustConsolidate = true;
    warnings.push(`working memory has ${working} entries (hard limit ${cfg.working.hardLimit})`);
  } else if (working >= cfg.working.softLimit) {
    warnings.push(`working memory has ${working} entries (soft limit ${cfg.working.softLimit})`);
  }
  if (semantic > cfg.semantic.maxLines) {
    mustConsolidate = true;
    warnings.push(`semantic memory has ${semantic} entries (cap ${cfg.semantic.maxLines})`);
  }
  if (procedural > cfg.procedural.maxLines) {
    mustConsolidate = true;
    warnings.push(`procedural memory has ${procedural} entries (cap ${cfg.procedural.maxLines})`);
  }
  return { cfg, working, semantic, procedural, warnings, mustConsolidate };
}

export async function readStdinJson() {
  try {
    const chunks = [];
    for await (const c of process.stdin) chunks.push(c);
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
