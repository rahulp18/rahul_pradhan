# Episode P5: Data Caching & Public Data Layer (2026-12-03)

**Status:** Built and about to be committed as "feat: phase 5 cached public data layer". P4 is `d845729`. Four browser checks are PENDING the owner (see below).

**Built** (spec: `prompt/phase-5.md`)
- Cached public reads in `src/db/queries.ts` (`getPublicPortfolio`, `getPublicProjectBySlug`, `getPublicProjectSlugs`) using `"use cache"` + `cacheTag("portfolio")`, mapped by pure DTOs in `src/db/dto.ts` and `src/db/public-types.ts`.
- Public components in `src/components/public/`, a manual refresh action (`src/server/actions/cache.ts`) and `refresh-cache-button.tsx` on the admin dashboard.

**Key decisions** (all in semantic/procedural)
- Public data leaves the server only as DTOs: no `*Key`, timestamps or phone (semantic contract).
- Build now queries the DB (DATABASE_URL needed at build); `/` builds static (30d/1y). Serverless cache/tag coordination to re-verify in P12 (procedural).

**Verification**
- typecheck, lint, build pass; `db:generate` reports no changes.
- Prod start with `DB_LOG=1`: `/` served 3x with zero SQL lines and identical HTML; no createdAt/phone/_key in the HTML.
- phase-verifier items 1-4 and 9 pass. Mutation audit: 35 call sites in 9 files all invalidate the cache.
- Items 5-8 PENDING owner browser checks: read-your-own-writes, upload invalidation, manual refresh, dev freshness.
- code-reviewer PASS; one nit (`next/image` `priority` -> `preload`) fixed.

**Minor notes**
- lucide-react has no brand icons; social icons are inline SVGs in `src/components/public/social-links.tsx`.
- A bash heredoc with many quotes silently wrote nothing; use the Write tool for multi-file output.

**Left over / next**
- Owner runs the P5 browser checks (items 5-8).
- Phase 6 next (`prompt/phase-6.md`). Keep the standing modern-UI requirement.
- P4 browser checks were resolved by the owner before P5 started.
