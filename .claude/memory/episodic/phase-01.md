# Episode P1: Foundation & Database (2026-12-03)

**Status:** Done and working; **not committed** (Phase 2 Step 0 commits it).

**Built**
- Moved the App Router to `src/app`; alias `@/*` → `./src/*`; placeholder folders for server/three/theme/store/components.
- Drizzle + Neon (`neon-http`, snake_case), 8 content tables + 3 enums, typed exports, zod v4 validators, read helpers (`getPortfolio()` etc.), idempotent seed with placeholder data.
- Scripts: `db:generate|migrate|push|studio|seed`, `typecheck`.

**Changes along the way**
- The owner switched to **pnpm 11** and added shadcn (base-nova / `@base-ui/react`, `cn` package) outside the Phase 1 prompt.
- `node_modules` was broken once (missing `next`/`cn`); the owner fixed it with a reinstall.

**Left over / next**
- Commit Phase 1, then start Phase 2 (`prompt/phase-2.md`).
