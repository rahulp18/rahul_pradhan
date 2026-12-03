# Phase 3 Prompt: Admin Dashboard (Content CRUD)

> Run with `/phase start 3` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 3 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 3: no image uploads (Phase 4), no public-page caching (Phase 5), no theming (Phase 6), no public pages (Phase 7), no 3D.

## Goal of this phase
Give the single admin a complete, polished dashboard at `/admin` to **create, edit, delete, and reorder** all portfolio content: Profile, Experience, Education, Projects, Skills, Certifications, Achievements, and Guide Script. Every write goes through an auth-checked, zod-validated Server Action.

## Current state (verified)
- Next.js **16.5.0** with `cacheComponents: true`. App Router in `src/app`, alias `@/*` → `./src/*`.
- **DB driver changed since Phase 1:** `src/db/index.ts` now uses **node-postgres** (`pg` `Pool` + `drizzle-orm/node-postgres`, `casing: "snake_case"`), not Neon HTTP. Interactive transactions (`db.transaction`) **are available**. `scripts/seed.ts` uses the same driver.
- **Phase 2 (auth) is built but NOT committed** (changes are staged). Files: `src/auth.ts`, `src/server/auth/guards.ts` (`getAdminSession`, `requireAdminPage`, `requireAdmin`, `UnauthorizedError`), `src/app/admin/login/page.tsx`, `src/app/admin/(protected)/layout.tsx` (header + sign-out, guarded inside `<Suspense>`), `src/app/admin/(protected)/page.tsx` (placeholder welcome).
- `src/db/schema.ts`: 8 content tables (`profile` singleton `id = 1`, `experience`, `education`, `project`, `skill`, `certification`, `achievement`, `guideScript`) + Auth.js tables. Types are exported (`Experience`, `NewExperience`, …).
- `src/db/validators.ts`: zod v4 schemas per table, several wrapped in `.refine(endAfterStart)`. Optional strings, URLs, and dates are transformed `"" → undefined`.
- `src/db/queries.ts`: public read helpers (ordered by `sortOrder`, then `createdAt`).
- UI: shadcn style **base-nova** on `@base-ui/react`. Only `src/components/ui/button.tsx` exists. `cn` comes from the official `cn` package (`@/lib/utils`); keep it.
- Project memory and agents live in `.claude/` (see `CLAUDE.md`). Use `/remember` for decisions and gotchas as they come up.

---

## Step 0: Close out Phase 2 and housekeeping (required, in order)
1. Read `.claude/memory/index.md`. If it doesn't show P2 as finished:
   - Run `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`. All must pass.
   - **Ask the owner** whether the browser checks from `prompt/phase-2.md` (admin login works; a non-admin account is rejected; sign-out works) have passed. Don't continue until they confirm.
   - Confirm that `git status` doesn't list `.env.local`, then commit: `feat: phase 2 single-admin authentication`.
   - Run `/consolidate end-of-phase 2`. Make sure memory records that **the DB driver is node-postgres (`pg` Pool), not neon-http**, superseding the old semantic entry.
2. **Pool singleton (dev-safety fix):** in `src/db/index.ts`, reuse the `Pool` across hot reloads so dev doesn't leak connections. Store it on `globalThis` in non-production, e.g. `const globalForDb = globalThis as unknown as { pgPool?: Pool }`. Keep `import "server-only"` and the existing exports. Record this with `/remember` as a gotcha (imp 4).
3. Read these local Next docs before writing code (paths are under `node_modules/next/dist/docs/app/`; use the `next-docs-expert` agent or Glob if a path fails):
   - `getting-started/mutating-data.md` (Server Functions, `useActionState`, `refresh`)
   - `guides/forms.md`
   - `api-reference/functions/updateTag.md`, `refresh.md`, `redirect.md`, `unstable_rethrow.md`
   - `guides/authentication.md` (Data Access Layer section: layout checks do **not** protect pages or actions)
   - `guides/authentication-with-cache-components.md`

## Step 1: Install
```
pnpm add react-hook-form @hookform/resolvers @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities react-markdown
pnpm dlx shadcn@latest add input textarea label select switch checkbox card table alert-dialog dialog tabs badge separator skeleton sonner dropdown-menu tooltip
```
- If pnpm's minimum-release-age policy blocks a package, **stop and tell the owner**. Don't edit `pnpm-workspace.yaml`.
- After the shadcn add, check that the generated components import `cn` from `@/lib/utils` and use `@base-ui/react` (the base-nova style). Don't hand-convert them to Radix.
- Confirm `@hookform/resolvers` supports **zod v4** in the installed version (check its README or types). If not, stop and report.

## Step 2: Validators refactor (`src/db/validators.ts`)
zod v4 does **not** allow `.omit()`, `.pick()`, or `.partial()` on object schemas that carry refinements. Restructure **without changing validation behavior**:
- For each entity, export a **base object** (no refine): `experienceBase`, `educationBase`, `projectBase`, and so on.
- Export the full schema as `base.refine(...)` (same names as today: `experienceSchema` etc., so `queries.ts` and the seed are unaffected).
- Export a **form schema** per entity that **omits image `...Url`/`...Key` fields** (Phase 4 owns those) and re-applies the date refine where relevant: `experienceFormSchema = experienceBase.omit({ logoUrl: true, logoKey: true }).refine(endAfterStart, rangeIssue)`. Do the same for every entity with images (profile: avatar and resume; project: cover and gallery; skill: icon; education: logo).
- Remove `profileUpdateSchema` if nothing uses it, or rebuild it from the base.
- Export `z.input` and `z.output` types for each form schema (`ExperienceFormInput`, `ExperienceFormValues`). React Hook Form needs both because of `.default()` and `.transform()`.
- Add `reorderSchema = z.object({ ids: z.array(z.uuid()).min(1).max(500) })`.

## Step 3: Server action infrastructure (`src/server/actions/_lib.ts`)
`import "server-only"` isn't allowed in a `"use server"` file, so put shared helpers here (no `"use server"`) and import them from the action files.
1. `type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> }`
2. `adminAction(schema, handler)`: a typed wrapper that, in order:
   1. `await requireAdmin()`
   2. `schema.safeParse(input)`. On failure, return `{ ok: false, error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(err).fieldErrors }`.
   3. Runs `handler(parsed.data)`.
   4. Calls `invalidatePortfolio()`.
   5. Returns `{ ok: true, data }`.

   Error handling: wrap in try/catch, call **`unstable_rethrow(err)` first** so Next's redirect/notFound control flow isn't swallowed. Map `UnauthorizedError` → `{ ok: false, error: "Your session has expired. Please sign in again." }`. Map Postgres unique violation (code `23505`; with drizzle + pg the code may be on `err.cause.code`, so check both) → a friendly field error (e.g. `slug: ["This slug is already used"]`, or skill `name: ["This skill already exists in that category"]`). Anything else: `console.error` server-side (no secrets) and return a generic error.
3. `src/server/cache.ts` exports `invalidatePortfolio()`, which calls `updateTag("portfolio")`. Phase 5 will tag public reads with `"portfolio"`; calling it now is harmless and keeps the contract in one place. Per the docs, `updateTag` in a Server Action also re-renders the current route, so admin lists refresh after mutations.
4. `nextSortOrder(table)`: returns `coalesce(max(sort_order), -1) + 1`, so new items append to the end.

## Step 4: Server actions (`src/server/actions/<entity>.ts`, each file `"use server"`)
For **experience, education, project, skill, certification, achievement**:
- `createX(input)` → `ActionResult<{ id: string }>`: insert with `sortOrder: await nextSortOrder(table)`
- `updateX(id, input)` → `ActionResult`: validate `id` with `z.uuid()`. **Never write image `...Url`/`...Key` columns** (form schemas omit them, so existing images stay untouched). Return "Not found" if 0 rows were updated.
- `deleteX(id)` → `ActionResult`
- `reorderX({ ids })` → `ActionResult`: in **one `db.transaction`**, set `sortOrder = index` for each id. Reject if any id doesn't exist.

Special cases:
- **profile:** `saveProfile(input)` upserts the singleton: `insert(profile).values({ id: 1, ...data }).onConflictDoUpdate({ target: profile.id, set: data })`. No delete.
- **guideScript:** `updateGuideScript(station, input)` only. There are exactly 6 fixed stations, so no create, delete, or station change. `reorderGuideScripts({ ids })` sets the station order.
- **project:** slug is unique and becomes part of a public URL later, so changing a slug shows a warning in the UI (Step 6) but is allowed.

Every exported action **must** go through `adminAction` (or call `requireAdmin()` first) and validate all arguments, including ids. Server actions are public HTTP endpoints.

## Step 5: Admin data access (`src/server/admin/queries.ts`)
`import "server-only"`. Every function starts with `await requireAdmin()`. Layout guards don't protect pages, because layouts and pages render in parallel.
- `getAdminDashboard()`: count per table + profile completeness (which important fields are empty)
- `listX()` for each entity (ordered by `sortOrder`, `createdAt`). `getX(id)` returns `X | null`. `getProfileForEdit()`. `listGuideScripts()`.

Don't add `"use cache"` here. Admin reads are request-time and render inside `<Suspense>` (with `cacheComponents`, the build fails otherwise).

## Step 6: Routes and UI
```
src/app/admin/(protected)/
  layout.tsx                 # keep the guard; add a sidebar nav + <Toaster/>
  page.tsx                   # dashboard (replace the Phase 2 placeholder)
  profile/page.tsx
  experience/page.tsx        # list + reorder
  experience/new/page.tsx
  experience/[id]/page.tsx   # edit (await params; notFound() if missing)
  education/…  projects/…  skills/…  certifications/…  achievements/…   (same 3 routes each)
  guide/page.tsx             # 6 stations, inline editors
```
Use a route segment named `projects` for the project entity, and `skills`, `certifications`, `achievements` likewise.

### Layout and navigation
- Responsive sidebar (collapses into a sheet or top menu under `md`). Links: Dashboard, Profile, Experience, Education, Projects, Skills, Certifications, Achievements, Guide script. Highlight the active link (small client component using `usePathname`).
- Mount sonner's `<Toaster />` once in the protected layout.
- Keep it minimal, monochrome, and neutral. Phase 6 owns the theme. Use shadcn tokens (`bg-background`, `text-muted-foreground`, …) so theming works later.

### Shared components (`src/components/admin/`)
- `PageHeader` (title, description, primary action slot)
- `SortableList`: dnd-kit vertical list with a drag handle and **keyboard sensor** (accessible reordering). Optimistic order on drop, then calls the entity's reorder action. On failure, revert the order and show a toast.
- `DeleteButton`: AlertDialog confirm ("Delete '<name>'? This can't be undone."), pending state, toast on result.
- Form fields wired to react-hook-form with label, description, and error message, plus `aria-invalid` and `aria-describedby`:
  - `TextField`, `TextareaField`, `SelectField`, `SwitchField`, `DateField` (`<input type="date">` → `YYYY-MM-DD`)
  - `MarkdownField`: Write/Preview tabs. Preview uses `react-markdown` with **no raw HTML** (the default; don't add `rehype-raw`).
  - `TagListField` for `techStack`: type and press Enter or comma to add, × to remove, no duplicates
  - `LinesField` for `highlights` and guide `lines`: repeatable textarea rows with add, remove, and move up/down
- `ImagePlaceholder`: shows the current image if a URL exists, otherwise "Image upload arrives in Phase 4". Read-only.
- `FormActions`: Save (pending spinner, disabled while submitting) and Cancel (back to list).

### Forms (client components, one per entity in `src/components/admin/forms/`)
- `useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(xFormSchema), defaultValues })`, using the **same** form schema as the server.
- Map DB rows to form defaults: `null` → `""`, arrays as-is.
- Submit with `startTransition(async () => { const res = await createX(values) … })`. On `fieldErrors`, call `form.setError` for each field. On success: toast, then `router.push` to the list (create) or stay on the page with a "Saved" toast (edit).
- **Experience:** a "I currently work here" switch clears and disables `endDate`.
- **Project:** "Generate from title" button for the slug (lower-case, hyphens, max 160 chars). When editing an existing project, show an inline warning if the slug changed.
- **Skill:** category select (enum values with readable labels); level as 1–5 segmented buttons or select.
- **Profile:** socials editor with fixed fields GitHub, LinkedIn, Twitter/X, and Website (URLs, optional), plus `availableForWork` switch.
- **Guide script:** one card per station (fixed order from `reorderGuideScripts`) with a `title` input and `LinesField`. Each card saves independently.
- Warn on unsaved changes when navigating away (`beforeunload` when `formState.isDirty`).

### List pages
- Each row shows the key fields (experience: role · company · date range "Jan 2023 – Present"; project: title, featured badge, slug), plus Edit and Delete.
- Empty state with an "Add your first …" call to action.
- Each async data component renders inside `<Suspense>` with a `Skeleton` fallback. Pages `await params` (a Promise).

### Dashboard (`/admin`)
- Cards with counts per section, linking to each list.
- A "Profile completeness" checklist (e.g. missing headline, bio, socials, avatar). Avatar is uploaded in Phase 4.
- A "Seeded placeholder content" notice if the profile bio still contains `(placeholder`.

## Step 7: Security and quality checklist (implement all of it)
- Every action: `requireAdmin()` → zod validation (ids included) → DB → `invalidatePortfolio()`. No action trusts client-supplied `sortOrder` except through `reorder*`.
- No client component imports `@/db`, `@/auth`, `@/server/admin/*`, or `@/server/actions/_lib`. Client components may import the action files (`"use server"`).
- Never write image url/key columns in this phase.
- Never render user markdown with `dangerouslySetInnerHTML`.
- Error messages to the client stay generic. Details go only to server logs, without secrets.
- Accessibility: every input has a label, errors are linked with `aria-describedby`, reordering works by keyboard, focus is visible.
- TypeScript strict, no `any`, no `@ts-ignore`. Named exports, except where Next requires a default.

## Constraints
- pnpm only. Don't touch `next.config.ts`, `AGENTS.md`, auth config, or the DB schema. **No migrations in this phase**; if you think one is needed, stop and ask.
- Don't modify `scripts/seed.ts`, except where the validators refactor requires an import fix. `pnpm run db:seed` must still work.
- Before using any Next API you're unsure about, check the local docs (or ask `next-docs-expert`). Don't rely on memory of older Next versions.
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass with 0 errors.
2. `pnpm run db:generate` reports **no changes** (no schema drift).
3. Logged out, `/admin/experience` redirects to `/admin/login`.
4. **Unauthorized action test:** write a temporary script or test page that calls `createExperience` without a session and confirms it returns `{ ok: false, error: <session expired message> }` with no row inserted. Delete the temporary code afterwards.
5. Manual CRUD as admin (`pnpm run dev`). For **each** of the 6 list entities: create → appears at the end of the list; edit → persists after reload; drag to reorder → persists after reload; delete with confirm → gone.
6. Validation: an end date before the start date shows a field error on `endDate`. A duplicate project slug shows "This slug is already used". A duplicate skill (same name and category) shows a field error. Server-side errors appear even if client validation is bypassed (temporarily call the action with bad data from a test).
7. Profile save works (upsert). Guide script: all 6 stations editable, line add/remove/reorder persists.
8. Existing seeded image url/key values (if any) are unchanged after editing a record (check in `pnpm run db:studio`).
9. Keyboard-only: reorder a list with the keyboard, then submit a form with Enter.
10. `pnpm run db:seed` still runs.

Items 3 and 5–9 need a browser. If you can't run them, give the owner exact click-by-click steps, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 3`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 3 admin content management` (never commit `.env.local`). Don't start Phase 4.
