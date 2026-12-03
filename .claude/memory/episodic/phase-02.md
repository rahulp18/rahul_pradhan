# Episode P2: Authentication (2026-12-03)

**Status:** Done, committed as `38ee866`. Phase 1 was committed earlier as `bb7d1e0`. The owner confirmed all browser checks passed: admin login works, a non-admin is rejected, sign-out works.

**Built**
- Auth.js v5 config in `src/auth.ts` (Drizzle adapter, only `ADMIN_EMAIL` allowed, database sessions).
- Guards in `src/server/auth/guards.ts`: `getAdminSession`, `requireAdminPage`, `requireAdmin`, `UnauthorizedError`. See the `requireAdmin()` contract in semantic.
- Admin login page, `(protected)` layout, Drizzle migration `0001` for the auth tables.

**Key decisions and changes**
- The DB driver moved from neon-http to node-postgres (`pg` Pool) so `db.transaction` works. Semantic DB decision updated; the old one is in `archive/superseded.md`.
- The same commit also initialized the project structure (Next.js, Tailwind, Postgres), so P1 and P2 history is split across two commits.

**Carried into P3 (formed at the start of Phase 3 work)**
- zod v4 refine gotcha and `updateTag`/`refresh` gotcha, both now in procedural.

**Left over / next**
- Phase 3 Admin Dashboard (`prompt/phase-3.md`), starting on the owner's request "implement phase 3".
