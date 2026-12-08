# Episode P14: Remove the 3D tour (2026-12-08), covers P10-P13 history

**Status:** Removal complete and verified (`pnpm run typecheck`, `lint`, `build` all clean; 76 files deleted). Uncommitted. NO redesign done: owner said "just clear it, I will later say what to do".
Naming note: `prompt/phase-14.md` (Evidence over Inventory) is a different, unstarted spec; "P14" here is this removal session. No episodic files exist for P6-P8, P10-P13.

**Backstory (P10-P13, now partly void)**
- P10 visitor interaction `42cbdfd`; P13 mansion environment (void). Voids: 3D tour, mansion, robot voice.
- Survived and still true: the 2D site redesign (premium surface kit, console kit, three typographic voices, skills-by-area section), palette rework (five spread hues, no pure white/black), `--input` contrast fix, Geist font-token fix, Satori/OG gotchas, `ui:preview` workflow (all in semantic/procedural).
- Last commit `15595c6` (classic redesign) deployed before the OG tracing fix; fix still uncommitted.

**What shipped in P14**
- Deleted `src/three`, `src/components/tour`, `src/store`, `landing.tsx`, `guide_script` table + admin page/form/action/validators/defaults/seed/nav/dashboard count, tracked model assets, 3D deps and the `models:*` scripts.
- Old `/classic` page moved to `src/app/page.tsx`; permanent `/classic -> /` redirect; OG at `src/app/opengraph-image.tsx`; sitemap, JSON-LD, project `navBase` updated; all "3D tour" CTAs removed (header, mobile nav, footer, hero). `CLAUDE.md` Project/Stack rewritten.
- Owner choices: keep five time-of-day phases; remove guide script fully; everything at `/`.

**Decisions** (semantic): 3D killed, do not re-propose; routing change.

**Minor lesson (not promoted):** Bash tool mangles apostrophes in quoted heredocs; use Write for multi-line content.

**Open / next**
- NEXT ACTION: owner states the visual direction for the complete redesign.
- Owner go-ahead needed: apply `drizzle/0002_dazzling_hawkeye.sql` to live Neon; delete ~16MB untracked `assets/models/*.fbx`.
- Commit OG tracing fix + removal, redeploy, check `/opengraph-image`.
- `prompt/phase-14.md` (Evidence over Inventory) specced, not started. P5 browser checks unconfirmed.
- P10 code-reviewer nits are moot (files deleted).
