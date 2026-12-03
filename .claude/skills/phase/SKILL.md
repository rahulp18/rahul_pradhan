---
name: phase
description: Start or finish a build phase of the portfolio roadmap. "/phase start N" executes prompt/phase-N.md with memory support; "/phase finish N" verifies, reviews, consolidates memory, and prepares the commit. Use only when the owner asks to start or finish a phase.
argument-hint: start <N> | finish <N>
disable-model-invocation: true
---

Phase command: $ARGUMENTS

## `start N`
1. Check `.claude/memory/index.md`. If phase N-1 isn't finished, tell the owner and ask before continuing.
2. Read `prompt/phase-N.md`. If it doesn't exist, stop and tell the owner it needs to be written first. Never improvise a phase.
3. Read `prompt/phases.md` for the boundaries, so you don't do work that belongs to other phases.
4. Update `index.md`: current phase `PN`, status "in progress", and today's date.
5. Execute the phase prompt exactly. While working:
   - Before writing Next-specific code, consult the **next-docs-expert** agent (or read the docs yourself) as the prompt requires.
   - Write decisions, owner preferences, and gotchas that cost more than one attempt to `.claude/memory/working.md` as they happen (`/remember` format). Don't log routine steps.
   - If the prompt says to stop and ask the owner (missing env, blocked package, OAuth setup), stop and ask.
6. When the prompt's work is done, run `/phase finish N` steps 1–3 and present the results.

## `finish N`
1. Delegate to the **phase-verifier** agent for phase N. Fix every ❌ that's in scope, then re-verify.
2. Delegate to the **code-reviewer** agent with phase N as context. Fix critical and important findings, and add review learnings with `imp ≥ 4` to working memory.
3. Show the owner: the verification table, the review verdict, and the items marked `NEEDS-OWNER`.
4. Run `/consolidate end-of-phase N`.
5. Commit only if the phase prompt says to, or the owner asks. Use the message from the prompt. Never commit `.env*` (except `.env.example`). Never push unless the owner asks.
