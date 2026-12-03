// SessionStart hook: injects project memory into Claude's context.
// Fires on startup, resume, clear, and after compaction, so memory survives context loss.
import { latestEpisodes, memoryStatus, readMem, readStdinJson } from "./lib.mjs";

const input = await readStdinJson();
const status = memoryStatus();
const { cfg } = status;

const strip = (t) => t.replace(/<!--[\s\S]*?-->/g, "").trim();

const sections = [
  "# Project memory (auto-loaded by .claude/hooks/memory-load.mjs)",
  "Protocol: .claude/memory/README.md. Write new observations to .claude/memory/working.md using the tag format there. Use /remember, /recall, /consolidate.",
  `Memory load: working ${status.working}/${cfg.working.hardLimit}, semantic ${status.semantic}/${cfg.semantic.maxLines}, procedural ${status.procedural}/${cfg.procedural.maxLines}.`,
];

if (status.warnings.length) {
  sections.push(
    `CONSOLIDATION ${status.mustConsolidate ? "REQUIRED" : "RECOMMENDED"}: ${status.warnings.join("; ")}. Run /consolidate ${status.mustConsolidate ? "before other work" : "at the next natural pause"}.`,
  );
}

if (input.source === "compact") {
  sections.push(
    "Context was just compacted. If anything salient from before compaction is missing below, add it to working memory now.",
  );
}

sections.push("## index.md\n" + strip(readMem("index.md")));
sections.push("## semantic.md\n" + strip(readMem("semantic.md")));
sections.push("## procedural.md\n" + strip(readMem("procedural.md")));
for (const ep of latestEpisodes(cfg.episodic.loadLatest)) {
  sections.push(`## episodic/${ep.name}\n` + strip(ep.text));
}
sections.push("## working.md\n" + strip(readMem("working.md")));

let context = sections.join("\n\n");
if (context.length > cfg.load.maxChars) {
  context =
    context.slice(0, cfg.load.maxChars) +
    "\n\n[...memory truncated: over load.maxChars. Run /consolidate to compress.]";
}

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context },
  }),
);
