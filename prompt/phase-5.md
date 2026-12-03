# Phase 5 Prompt: Data Caching & Public Data Layer

> Run with `/phase start 5` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 5 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 5: no theming (Phase 6), no real public pages or SEO (Phase 7), no 3D.

## Goal of this phase
Build the **public read layer** that the classic page (Phase 7) and the 3D tour (Phases 8–10) will consume:
1. All public reads are cached with Next 16's `"use cache"` + `cacheLife` + `cacheTag("portfolio")`. Visitors get static-fast pages, and the database is hit only when content changes.
2. Every admin write (server actions, uploads) invalidates the cache, so edits show **immediately** (read-your-own-writes).
3. Public data leaves the server only as **DTOs** (no upload keys, internal timestamps, or private fields), because Phase 8 will serialize it into the page for a client-side 3D scene.
4. One function, `getPublicPortfolio()`, feeds both the classic view and the 3D view.

## Current state (verified)
- Next.js **16.5.0** with `cacheComponents: true` (`next.config.ts`). App Router in `src/app`.
- DB: Neon Postgres via node-postgres (`pg` Pool on `globalThis` in dev) + Drizzle (`casing: "snake_case"`), `src/db/index.ts` (`import "server-only"`).
- `src/db/queries.ts`: plain, **uncached** public read helpers (`getProfile`, `getExperiences`, `getEducation`, `getProjects`, `getFeaturedProjects`, `getProjectBySlug`, `getSkills`, `getSkillsGroupedByCategory`, `getCertifications`, `getAchievements`, `getGuideScripts`, `getPortfolio`, type `Portfolio`). They return raw rows, including `*Key` columns and timestamps. **Nothing in `src/app` uses them yet.**
- `src/server/admin/queries.ts`: admin reads, each calling `requireAdmin()`. These must **stay uncached**.
- `src/server/cache.ts`:
  - `invalidatePortfolio()` calls `updateTag("portfolio")`. Server Actions only. It's already called by `adminAction` in `src/server/actions/_lib.ts` after every successful mutation.
  - `invalidatePortfolioFromRoute()` calls `revalidateTag("portfolio", { expire: 0 })`. It's used in UploadThing callbacks (`src/server/uploadthing/core.ts`).
- `src/app/page.tsx` is still the create-next-app boilerplate.
- `next.config.ts` already allows UploadThing images (`*.ufs.sh`) for `next/image`.
- Owner standing requirement (memory): **every new screen must look modern and polished**, even placeholders.

---

## Step 0: Prerequisites (required)
1. Read `.claude/memory/index.md` and `working.md`. If the owner's **Phase 4 browser checks** are still pending (a todo in working memory), **ask the owner** to confirm them. In particular, confirm that `onUploadComplete` fires in local dev and that replace/remove deletes old files. Don't continue until they confirm. If P4 isn't committed, commit it (`feat: phase 4 uploads with uploadthing`) and run `/consolidate end-of-phase 4`.
2. Read these local docs in full and follow them over your memory (`node_modules/next/dist/docs/app/`, or ask the `next-docs-expert` agent):
   - `api-reference/directives/use-cache.md`: cache keys, **serialization**, **thrown errors lose their class**, constraints, **runtime caching considerations**, troubleshooting ("Build Hangs")
   - `api-reference/functions/cacheLife.md` (preset profiles, "set a cacheLife in every scope", nested caching)
   - `api-reference/functions/cacheTag.md`, `updateTag.md`, `revalidateTag.md`
   - `getting-started/caching.md` and `getting-started/revalidating.md`
   - `guides/data-security.md` (the Data Transfer Object section)

## Step 1: Public DTOs (`src/db/public-types.ts` + `src/db/dto.ts`)
Define the public shapes and **pure** mapping functions (no DB, no Next imports, so they're unit-testable):
- `PublicProfile`: `fullName`, `headline`, `bio`, `location`, `email`, `avatarUrl`, `resumeUrl`, `socials`, `availableForWork`. **Exclude** `phone` (privacy default; leave a code comment saying the owner can opt in), all `*Key` fields, `id`, and timestamps.
- `PublicExperience`, `PublicEducation`, `PublicProject` (with `gallery: { url, alt }[]`, keys stripped), `PublicSkill`, `PublicCertification`, `PublicAchievement`, `PublicGuideScript` (`station`, `title`, `lines`).
- Keep `id` on list items (stable React keys). Keep `slug` on projects. Drop `sortOrder`, `createdAt`, `updatedAt`, and every `*Key`.
- `PublicPortfolio`:
  ```ts
  {
    profile: PublicProfile | null;
    experiences: PublicExperience[];
    education: PublicEducation[];
    projects: PublicProject[];          // all, in sortOrder
    featuredProjects: PublicProject[];  // derived from projects (featured === true), not a second query
    skillsByCategory: { category: SkillCategory; label: string; skills: PublicSkill[] }[]; // only non-empty categories, enum order
    certifications: PublicCertification[];
    achievements: PublicAchievement[];
    guide: PublicGuideScript[];         // in sortOrder; always the 6 stations if seeded
    generatedAt: string;                // ISO timestamp of when this cache entry was computed
  }
  ```
- Reuse the existing readable category labels if Phase 3 created them (check `src/lib/admin-options.ts`). Move them to a shared module if needed; don't duplicate them.
- Every field must be plain serializable data: strings, numbers, booleans, null, arrays, plain objects. No `Date` objects (convert to ISO strings) and no class instances.

## Step 2: Cached public queries (rewrite `src/db/queries.ts`)
Rewrite it as the **public cached read layer**. Keep `import "server-only"`.
- Each exported reader is `async`, starts with `"use cache"`, then calls `cacheLife("max")` and `cacheTag("portfolio")` (explicit in **every** scope, per the docs). Content only changes when the admin edits it, and every edit invalidates the tag, so `"max"` is correct.
- Exports:
  - `getPublicPortfolio(): Promise<PublicPortfolio>`: runs the table queries in parallel (one query per table) and maps them through the DTO functions. This is the main entry point.
  - `getPublicProjectBySlug(slug: string): Promise<PublicProject | null>`: its own cached scope, keyed by `slug`. **Return `null` for "not found"; never throw** (errors thrown inside cached functions lose their class across the cache boundary).
  - `getPublicProjectSlugs(): Promise<string[]>` (for `generateStaticParams` in Phase 7).
- Remove the old raw exports (`getPortfolio`, `Portfolio`, `getProfile`, …) once nothing imports them. Run `grep -r "@/db/queries" src scripts` first. If anything still uses them, migrate it to the new API.
- Don't read `cookies()`, `headers()`, `searchParams`, or the session anywhere in this file. Cached scopes can't access request data, and this data is identical for every visitor.
- **`generatedAt`:** compute it inside the cached scope. Check the docs for whether `new Date()` inside `"use cache"` is allowed during prerendering. If the docs or the dev overlay object, follow the fix the docs give, and record the outcome with `/remember`.

## Step 3: Invalidation contract (`src/server/cache.ts`)
- Keep both helpers. Add a top-of-file comment documenting the contract: **public reads are tagged `"portfolio"`. Server Actions call `invalidatePortfolio()`. Route handlers and UploadThing callbacks call `invalidatePortfolioFromRoute()`. Nothing else may write content.**
- Audit that every mutation path calls one of them. `grep` for `db.insert`, `db.update`, `db.delete`, and `tx.` in `src/server/**`, and confirm each path ends in an invalidation (through `adminAction`, or an explicit call in UploadThing callbacks and gallery/remove actions). Report the audit as a table (file → mutation → invalidation).
- **Manual refresh for out-of-band edits.** `pnpm run db:seed` and edits in `db:studio` bypass the app, so the public cache would stay stale. Add a server action `refreshPublicCache()` (via `adminAction` with an empty schema) and a "Refresh public site cache" button on the admin dashboard (`/admin`). Style it to match the existing admin UI, with a confirmation toast showing the time.

## Step 4: Query logging for verification (`src/db/index.ts`)
Add an opt-in Drizzle logger: when `process.env.DB_LOG === "1"`, log each query's SQL text only. **Never log params**, which can contain personal data. Off by default. Document `DB_LOG` in `.env.example` as optional. This lets you prove cache hits: no query lines are printed when the cache serves the page.

## Step 5: Replace the boilerplate home page (`src/app/page.tsx`)
A temporary but **polished** landing that consumes `getPublicPortfolio()`, so caching can be verified end to end. Phase 7 builds the real classic page and Phase 8+ the 3D tour.
- Centered, minimal, monochrome (Tailwind tokens only; Phase 6 owns theming): avatar (`next/image`, rounded, `sizes` set, fallback initials if there's no avatar), `fullName`, `headline`, an "Available for work" badge when true, social links as icon buttons (`lucide-react`, accessible labels), and a subtle "Portfolio tour coming soon" line.
- A small footer showing `Updated <generatedAt>`, formatted in a client component with the visitor's locale. This makes cache hits and invalidation visible during testing.
- If `profile` is null, show a tasteful "Coming soon" state instead.
- No admin link, no counts, no raw data dumps.
- Replace the default `metadata` in `src/app/layout.tsx` with a neutral title like `"Portfolio"`. Full SEO is Phase 7.
- Remove the unused create-next-app assets in `public/` (`next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`) if nothing references them. Grep first.

## Step 6: Build-time behavior (understand and document)
With Cache Components, cached scopes reached during `next build` are **prerendered at build time**, so **`next build` now queries the database.** Then:
- Confirm `pnpm run build` succeeds with `.env.local` present, and report how the build output marks `/` (static or partial prerender symbol). Explain it in one line.
- If the build hangs with "Filling a cache during prerender timed out", follow the docs' troubleshooting section. A likely cause is an open `pg` Pool keeping the worker alive, or uncached data leaking into a cached scope. Fix the root cause, don't paper over it, and record it with `/remember`.
- Record these deployment facts with `/remember` for Phase 12: (1) `DATABASE_URL` must be available **at build time**; (2) with the default in-memory cache handler on serverless, runtime cache entries may not persist across instances, and tag invalidation across instances depends on the platform (see "Distributed Tag Coordination" in `config/next-config-js/cacheHandlers.md`). Re-verify on the real host in Phase 12.

## Constraints
- pnpm only. No new dependencies unless the docs require one; ask the owner first.
- **No migrations.** Don't change the schema, auth, the upload router logic, or admin data reads (admin reads stay uncached and call `requireAdmin()`).
- `"use cache"` must never wrap anything that reads cookies, headers, the session, or `requireAdmin()`.
- Don't build Phase 7 pages (`/classic`, `/projects/[slug]`) or Phase 6 theming.
- TypeScript strict, no `any`. Named exports (default only where Next requires it).
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. `pnpm run db:generate` reports no changes. Report the build-output symbol for `/`.
2. `grep -r "@/db/queries" src` shows only the new API in use. No client component imports `@/db/*`.
3. **DTO check:** the HTML of `/` (`curl http://localhost:3000`, or view source) contains no `avatarKey`/`resumeKey`/`*_key` values, no `phone`, and no `createdAt`.
4. **Cache hit:** `pnpm run build && DB_LOG=1 pnpm run start` (on Windows/PowerShell: `$env:DB_LOG="1"; pnpm run start`). Load `/` three times. After the first load (or zero, if it was prerendered at build), **no SQL lines are logged**, and the `Updated …` timestamp stays the same.
5. **Read-your-own-writes (server action):** with the production server running, edit the profile headline in `/admin/profile`, then reload `/`. The new headline appears immediately, the `Updated` timestamp changes, and SQL lines are logged once and then stop.
6. **Upload invalidation (route path):** replace the avatar in the admin, then reload `/`. The new avatar appears immediately.
7. **Manual refresh:** change the headline directly in `pnpm run db:studio`. `/` still shows the old value (cached). Click "Refresh public site cache" on `/admin`, and `/` shows the new value.
8. `pnpm run dev` still works, and the admin pages still show fresh data (uncached admin reads).
9. Mutation audit table from Step 3: every write path invalidates.

Items 4–8 need running servers and a browser. Run what you can (curl plus server logs work for 3 and 4). For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 5`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 5 cached public data layer` (never `.env.local`). Don't start Phase 6.
