// Stop hook: enforces memory thresholds.
// Over the hard limit, it blocks Claude from finishing once and asks it to consolidate.
// Over the soft limit, it only shows a notice. The stop_hook_active guard prevents loops.
import { memoryStatus, readStdinJson } from "./lib.mjs";

const input = await readStdinJson();
if (input.stop_hook_active) process.exit(0);

const status = memoryStatus();

if (status.mustConsolidate) {
  process.stdout.write(
    JSON.stringify({
      decision: "block",
      reason:
        `Memory over threshold: ${status.warnings.join("; ")}. ` +
        "Before finishing, consolidate memory: delegate to the memory-keeper agent " +
        "(or follow .claude/memory/README.md §5), then give the owner a one-line report.",
    }),
  );
} else if (status.warnings.length) {
  process.stdout.write(
    JSON.stringify({
      systemMessage: `Memory notice: ${status.warnings.join("; ")}. Consider running /consolidate.`,
    }),
  );
}
process.exit(0);
