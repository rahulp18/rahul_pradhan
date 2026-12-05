# Phase 14: Evidence over inventory (classic view content architecture)

**Status:** specced, not started. Owner request follow-up, 2026-12-05.

## Why this phase exists

Phase 13's follow-up work made `/classic` look like a senior engineer's page: a three-voice
typographic system (serif document voice, sans interface, mono instrumentation), registration
marks used sparingly, work before biography, and skills that promote rather than self-grade.

That was all surface. The page still has a resume's *information architecture*, and three gaps
cannot be closed with CSS because the data does not exist yet:

1. **A project cannot state what it achieved.** `project` has `title`, `summary`, `description`,
   `techStack` - and no outcomes field. `experience` already has `highlights: text[]`, which is
   exactly the right shape, so project cards currently lead with a tech chip list where they
   should lead with a result.
2. **The hero stats measure the wrong things.** `heroStats()` in `src/lib/portfolio-stats.ts`
   derives "Years of experience / Projects shipped / **Technologies used** / Certifications".
   Counting technologies is a junior signal - it is what a portfolio reports when it has no
   outcomes to report - and the instrument rail now renders it at `text-4xl`.
3. **There is no evidence of thinking.** No writing, notes, talks or deep dives. For the
   "knowledgeable person" half of the brief this is the single strongest missing proof, and
   there is no table for it.

## Scope

### 1. Project outcomes

- Migration: add `highlights: text().array().notNull().default(emptyTextArray)` to `project`,
  mirroring `experience.highlights` exactly (same column type, same default helper).
- `PublicProject` gains `highlights: string[]`; update `src/db/queries.ts` and
  `src/db/public-types.ts`.
- Admin: reuse the existing repeatable-string-list control from the experience form rather than
  building a second one. Check `src/components/admin/forms/` before writing anything.
- Render: on `ProjectCard` and `SpotlightCard`, the first highlight replaces the tech chips as
  the line directly under the title. Tech chips drop to the card footer. On
  `/projects/[slug]`, highlights render as a list above the long description.
- Zod schema and server action validation updated alongside.

### 2. Authored metrics in place of derived counts

- Migration: a `metric` table - `id`, `label` (varchar 60), `value` (varchar 40),
  `caption` (varchar 120, nullable), `sortOrder`, timestamps. Keep it a flat owner-authored
  list; do not try to compute these.
- `heroStats()` returns authored metrics when any exist and falls back to today's derived
  counts when the table is empty, so the page never regresses for a fresh install.
- **Drop "Technologies used" from the derived fallback regardless.**
- Admin CRUD page under `src/app/admin/(protected)/metrics/`, following the shape of the
  existing achievements admin.

### 3. A writing surface

- Migration: a `note` table - `id`, `title`, `slug` (unique), `summary`, `body` (markdown),
  `publishedAt` (date, nullable - null means draft), `sortOrder`, timestamps.
- Public: a `Writing` section on `/classic` between Projects and Experience, listing published
  notes only (title, date, summary). Route `/notes/[slug]` renders the body through the
  existing safe `Markdown` component - no raw HTML, same `urlTransform` restrictions.
- Add notes to `sitemap.ts`; give `/notes/[slug]` metadata and JSON-LD the way
  `/projects/[slug]` already does.
- Admin CRUD with a draft/published toggle.
- Section index numbers on `/classic` shift accordingly, and `buildNavItems()` in
  `src/components/public/public-shell.tsx` gains the entry.

## Constraints

- Every mutating server action and route handler calls `requireAdmin()`.
- No client component imports `@/auth`, `@/db` or `src/server/*`.
- `cacheComponents` is on: anything reading cookies or the session renders inside `<Suspense>`
  and never carries `"use cache"`. Cached reads use the existing `"portfolio"` cache tag, and
  the new admin actions must `updateTag("portfolio")` like the current ones do.
- Read `node_modules/next/dist/docs/` (or ask `next-docs-expert`) before writing anything
  Next-specific. This is Next.js 16.5, not the version in training data.
- No new dependencies.

## Definition of done

- [ ] `pnpm run db:generate` produces three migrations; `pnpm run db:migrate` applies cleanly.
- [ ] `pnpm run typecheck`, `pnpm run lint` and `pnpm run build` all pass.
- [ ] A project with highlights leads its card with an outcome, not a tech list; a project
      without highlights renders exactly as it does today (no empty space, no placeholder).
- [ ] With the `metric` table empty, the hero rail matches current behaviour minus
      "Technologies used". With rows present, it shows them instead.
- [ ] A draft note is invisible on `/classic`, at `/notes/[slug]` and in `sitemap.ts`.
- [ ] Admin: each new type can be created, edited, reordered and deleted, and the public page
      reflects the change without a redeploy.
- [ ] Owner has viewed `/classic` in a real browser at mobile and desktop width.
