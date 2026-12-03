# Project Memory Protocol

This folder is Claude's long-lived memory for this project. It is modeled on human memory: notice a lot, keep little, strengthen what gets reused, consolidate periodically ("sleep"), and forget what stops mattering.

Thresholds live in [config.json](config.json). The hooks in `.claude/hooks/` read the same numbers.

---

## 1. Memory tiers

| Tier | File | Human analogue | Loaded at session start? | Cap |
|---|---|---|---|---|
| Index | `index.md` | "Where am I, what's next" | Yes (always) | ~15 lines |
| Working | `working.md` | Short-term memory | Yes | soft 20 / hard 30 entries |
| Semantic | `semantic.md` | Long-term facts and decisions | Yes | 150 lines |
| Procedural | `procedural.md` | Learned skills, gotchas, how-tos | Yes | 100 lines |
| Episodic | `episodic/phase-NN.md` | Story of each phase | Only the latest | 30 lines each |
| Archive | `archive/*.md` | Faded / superseded memories | **No** (searched only via `/recall`) | none |

The conversation itself is "sensory memory". It is lost on compaction or session end unless something is written down.

---

## 2. Entry format

Every memory line in `working.md`, `semantic.md`, and `procedural.md` starts with a tag block:

```
- [imp:4|seen:1|last:P2|date:2026-12-03|type:decision] Use database sessions so access can be revoked by deleting rows. Why: single admin, revocation matters more than edge speed.
```

| Tag | Meaning |
|---|---|
| `imp` | Importance 1–5 (salience, see §3) |
| `seen` | Times this memory was reinforced (re-encountered, re-used, re-confirmed) |
| `last` | Last phase in which it was used or confirmed (`P1`…`P12`) |
| `date` | Date first recorded (absolute, `YYYY-MM-DD`) |
| `type` | `decision` · `preference` · `gotcha` · `contract` · `fact` · `todo` · `external` |

For `decision` and `preference` entries, include a **Why:** clause. A rule without its reason can't be applied to edge cases.

---

## 3. Encoding: what to keep and what not to keep

### Salience score (`imp`)
| imp | Keep when… | Examples |
|---|---|---|
| **5** Critical | Forgetting it causes a security hole, data loss, or contradicts the owner | Owner corrections and preferences; "every server action must call `requireAdmin()`"; never read `.env.local` |
| **4** High | A decision with rationale, or a non-obvious gotcha that cost more than one attempt | "`cacheComponents` requires session reads inside `<Suspense>`"; "pnpm, not npm" |
| **3** Useful | Context that helps this or the next phase | "Seed creates 6 guide_script rows" |
| **2** Minor | Small detail, probably re-derivable | Exact version of a dev dependency |
| **1** Noise | **Don't record** | Transient errors already fixed, command output |

### Never store
- **Secrets or personal data**: tokens, connection strings, passwords, real emails or phones. Store only *names* of env vars.
- **Anything the repo already records**: code structure, file lists, git history, contents of `CLAUDE.md` or `prompt/*.md`. Point to the file instead.
- Step-by-step logs of what you did. Episodic summaries capture outcomes, not keystrokes.
- Unverified guesses. Mark uncertain items `type:todo` with "verify:" or don't store them.
- Duplicates. Reinforce the existing entry instead (`seen+1`, update `last`).

---

## 4. Triggers: when to write, when to consolidate

| Trigger | Action |
|---|---|
| Owner states a preference or corrects you | Write to `working.md` immediately (`imp:5`, `type:preference`) |
| A decision is made, or a gotcha costs more than one attempt | Write to `working.md` (`imp:4`) |
| You re-use or re-confirm an existing memory | Reinforce it in place: `seen+1`, `last:<current phase>` |
| `working.md` ≥ **soft limit** (20) | Consolidate at the next natural pause (the Stop hook shows a notice) |
| `working.md` ≥ **hard limit** (30), or semantic/procedural over cap | **Must consolidate before finishing** (the Stop hook blocks until you do) |
| **End of every phase** | Full consolidation + write `episodic/phase-NN.md` + update `index.md` |
| Conversation is getting long (many tool calls, large outputs) | Flush salient items to `working.md` *before* context compaction loses them |
| After compaction or resume | The SessionStart hook re-injects memory automatically |

---

## 5. Consolidation ("sleep")

Run via `/consolidate`, which delegates to the `memory-keeper` agent. Steps, in order:

1. **Read** `config.json`, `index.md`, every tier file, and the current phase number.
2. **Deduplicate.** Merge working entries that say the same thing. Merging adds their `seen` counts.
3. **Resolve conflicts.** If a working entry contradicts a long-term one, the newer *verified* fact wins. Move the old one to `archive/superseded.md` with `superseded-by:` and the date.
4. **Promote** from working to long-term:
   - `imp ≥ 4` → promote (`decision`/`fact`/`contract`/`preference` → `semantic.md`; `gotcha`/how-to → `procedural.md`)
   - `imp 3` and `seen ≥ 2` → promote
   - `imp 3` and `seen 1` → don't promote; fold into the episodic summary
   - `imp ≤ 2` → drop (a one-line mention in the episodic summary at most)
   - `type:todo` still open → keep in working (carry over)
5. **Reinforce.** If a promoted item already exists in long-term memory, update that entry (`seen+1`, `last`) instead of adding a new one.
6. **Decay.** Long-term entries with `imp ≤ 3` whose `last` is ≥ `unusedPhasesBeforeArchive` (3) phases behind the current phase move to `archive/faded.md`. `imp 5` never decays.
7. **Compress if over cap.** If `semantic.md` or `procedural.md` exceeds its `maxLines`, merge related entries into one denser line, tighten wording, then archive the lowest-`imp` / oldest-`last` entries until under the cap.
8. **Episodic summary** (at phase end, or when consolidating mid-phase with a lot of history): write or update `episodic/phase-NN.md`, ≤ 30 lines. Cover what was built, key decisions with links to the semantic entries, problems hit and how they were solved, what's left, and verification status.
9. **Clear working memory.** Remove everything promoted or dropped. Keep only open todos and items from the current, unfinished task.
10. **Update `index.md`**: current phase, status, next action, and the last consolidation date.
11. **Report** counts: promoted / reinforced / archived / dropped / carried over.

---

## 6. Recall

- `semantic.md`, `procedural.md`, `index.md`, `working.md`, and the latest episodic file are injected at session start (SessionStart hook, also after compaction).
- For anything older, use `/recall <topic>`. It searches every tier including the archive. If an archived memory proves relevant again, **restore** it to its tier with `seen+1` ("remembering strengthens memory").

---

## 7. Hygiene rules
- Write dates as absolute dates (`2026-12-03`), never "yesterday" or "last week".
- One fact per line. Link related entries by quoting a short keyword, not by line number.
- Memory describes the **past**. If a memory names a file, function, or flag, verify it still exists before acting on it.
- Owner instructions in the current conversation always override memory.
