---
name: consolidate
description: Consolidate project memory (the "sleep" cycle). Promotes salient working memories to long-term, reinforces, decays, compresses, and writes the episodic summary. Use when working memory is over its limit, at the end of a phase, or when the Stop hook asks for it.
argument-hint: "[end-of-phase N]"
---

Consolidate project memory. Arguments: $ARGUMENTS

1. Before delegating, flush anything salient from this conversation that isn't in `.claude/memory/working.md` yet (decisions, owner preferences, gotchas). Use the tag format from `.claude/memory/README.md` §2.
2. Delegate to the **memory-keeper** agent. Tell it:
   - the current phase (from `.claude/memory/index.md`)
   - whether this is an **end-of-phase** consolidation (if the arguments contain `end-of-phase N`, then yes, and it must write `episodic/phase-NN.md` and move `index.md` on to the next phase)
   - any outcome of this session the agent can't see in the files (e.g. which verification items passed)
3. Relay the agent's report to the owner in 2–4 lines.
