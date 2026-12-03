---
name: remember
description: Save something to the project's working memory (.claude/memory/working.md) with a salience score. Use when the owner says "remember…", states a preference or correction, or when a decision or non-obvious gotcha comes up during work.
argument-hint: <what to remember>
---

Save this to project memory: $ARGUMENTS

1. Read `.claude/memory/README.md` §2–§3 if they aren't already in context.
2. **Filter.** If it's a secret, personal data, already recorded in the repo (code, `CLAUDE.md`, `prompt/*.md`, git history), or noise (imp 1), don't store it. Tell the owner why in one line and stop.
3. **Check for an existing memory.** Grep `.claude/memory/` (all tiers, including archive) for the key terms.
   - Same fact already stored → reinforce it in place: `seen+1`, `last:<current phase>`. Restore it from the archive if that's where it was.
   - Contradicts an existing fact → add the new one to working memory with `type` set and a note: `conflicts-with: "<short quote>"`. Consolidation resolves it.
4. **Otherwise** append one line under the marker in `.claude/memory/working.md`:
   `- [imp:N|seen:1|last:P<current>|date:<today YYYY-MM-DD>|type:<type>] <fact>. Why: <reason, for decision/preference>`
   Score `imp` with the README §3 rubric. Owner preferences and corrections are always `imp:5`.
5. Reply with one line: what was stored, its tier, and its imp. If working memory is now at or over the soft limit (see `config.json`), add "Consider /consolidate."
