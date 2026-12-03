# Phase 4 Prompt: Image & File Uploads (UploadThing)

> Run with `/phase start 4` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 4 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 4: no public-page caching (Phase 5), no theming (Phase 6), no public pages (Phase 7), no 3D.

## Goal of this phase
Let the admin upload, replace, and remove every image and file the schema already has columns for: the profile avatar and resume PDF, experience and education logos, the project cover and gallery, and skill icons. Uploads go through UploadThing. **Only the admin can upload.** The DB stores `url` + `key`. Replaced or removed files are deleted from UploadThing, and nothing is left orphaned without a way to clean it up.

## Current state (verified)
- Next.js **16.5.0**, `cacheComponents: true`, App Router in `src/app`. DB is Neon Postgres via **node-postgres** (`pg` Pool on `globalThis` in dev) + Drizzle (`casing: "snake_case"`), so `db.transaction` is available.
- Auth (Phase 2): `requireAdmin()` (throws `UnauthorizedError`), `requireAdminPage()`, `getAdminSession()` in `src/server/auth/guards.ts`.
- Admin CMS (Phase 3, **may not be committed yet**, see Step 0):
  - `src/server/actions/_lib.ts`: `adminAction(schema, handler, { unique })` (requireAdmin → zod → handler → `invalidatePortfolio()`), `ActionError`, `ActionResult`, `fillNull`, `nextSortOrder`, `reorderInTransaction`
  - `src/server/cache.ts`: `invalidatePortfolio()` → `updateTag("portfolio")` (**Server Actions only**)
  - Actions per entity in `src/server/actions/*.ts`; admin reads in `src/server/admin/queries.ts`
  - `src/db/validators.ts`: `*Base` objects, full `*Schema`, and `*FormSchema` that **omit** all image `...Url`/`...Key` fields and `gallery`
  - Forms in `src/components/admin/forms/*` show `<ImagePlaceholder label url />` (`src/components/admin/image-placeholder.tsx`) for avatar, resume, logo (experience, education), project cover, and skill icon
  - Shared UI: `sortable-list.tsx` (dnd-kit), `delete-button.tsx`, `use-admin-form.ts`, shadcn base-nova components, sonner toasts
- Image columns in `src/db/schema.ts`: `profile.avatarUrl/avatarKey`, `profile.resumeUrl/resumeKey`, `experience.logoUrl/logoKey`, `education.logoUrl/logoKey`, `project.coverUrl/coverKey`, `project.gallery` (jsonb `{ url, key, alt? }[]`), `skill.iconUrl/iconKey`. Certifications and achievements have no images.
- Known gotcha (memory): Drizzle `.set()` ignores `undefined`. To clear a column, pass `null` explicitly.

---

## Step 0: Close out Phase 3 and read the docs (required)
1. Read `.claude/memory/index.md`. If P3 isn't marked finished and committed:
   - Run the `phase-verifier` agent for phase 3, then the `code-reviewer` agent. Fix in-scope ❌ and critical/important findings.
   - **Ask the owner** to confirm the browser checks from `prompt/phase-3.md` (CRUD, reorder, validation, keyboard). Don't continue until they confirm.
   - Commit `feat: phase 3 admin content management` (never `.env.local`), then run `/consolidate end-of-phase 3`.
2. **Read the installed UploadThing docs and types** before writing code. The API changed across majors, so don't rely on memory.
   - `node_modules/uploadthing/README.md` and the `.d.ts` files for `uploadthing/next` (`createUploadthing`, `createRouteHandler`, `UploadThingError`), `uploadthing/server` (`UTApi`), and `@uploadthing/react` (`generateReactHelpers`, `useUploadThing`).
   - Confirm and note with `/remember`:
     - (a) the env var name (expected `UPLOADTHING_TOKEN`)
     - (b) whether `.input()` accepts **zod v4** (Standard Schema). If it doesn't, stop and report.
     - (c) whether `onUploadComplete` **runs locally in dev without a public callback URL**. If it doesn't, stop and tell the owner the options.
     - (d) that `awaitServerData` makes the client wait for `onUploadComplete`, and what its default is
     - (e) the field name of the returned file URL (expected `ufsUrl`; `url` is deprecated)
     - (f) the `UTApi` method names for deleting, listing, and usage info
3. Local Next docs (`node_modules/next/dist/docs/app/`): `api-reference/functions/revalidateTag.md`, `api-reference/components/image.md` (the `remotePatterns` section), `getting-started/route-handlers.md`. `updateTag` **can't** be used in route handlers or in UploadThing callbacks.

## Step 1: Install and environment
```
pnpm add uploadthing @uploadthing/react
```
- If pnpm's minimum-release-age policy blocks a version, **stop and tell the owner**. Don't edit `pnpm-workspace.yaml`.
- `.env.example`: add `UPLOADTHING_TOKEN=""` with a comment (dashboard → API Keys at https://uploadthing.com).
- `src/lib/env.ts`: add `UPLOADTHING_TOKEN` as **required**, keeping the existing pattern and never printing values.
- Check that the key exists with `grep -oE '^[A-Z_]+=' .env.local`. If it's missing, **stop and ask the owner** to add it. Never read `.env.local` values.

## Step 2: Upload design (follow exactly)
**Persist in `onUploadComplete` on the server, not from the client.** The client never sends a URL or key to the DB; UploadThing's verified server callback does. This removes a whole class of "client injects a foreign URL" bugs.

Flow for every endpoint:
1. The client calls `startUpload(files, input)`. `input` is zod-validated by `.input()` and says *which record* the file belongs to.
2. `middleware({ input })`:
   - `await requireAdmin()`. Map `UnauthorizedError` → `throw new UploadThingError("Unauthorized")`.
   - Check that the target record exists, and for the gallery that the total stays ≤ 8.
   - Return the metadata `{ entity, id }`.
3. `onUploadComplete({ metadata, file })`, in **one DB transaction**:
   - Read the current `key` for that field.
   - Write the new `url` (`file.ufsUrl`) and `key`.
   - For the gallery, **append atomically in SQL**: `gallery = gallery || jsonb_build_array(jsonb_build_object('url', $1, 'key', $2))`. Multi-file uploads call `onUploadComplete` once per file, concurrently, so read-modify-write in JS would lose images.
   - After commit, delete the **old** key from UploadThing (best-effort: log failures without secrets, never throw), then call `invalidatePortfolioFromRoute()` (Step 3).
   - Return `{ url: file.ufsUrl }` to the client.
4. The client gets `onClientUploadComplete`, shows a toast, and calls `router.refresh()`. Use `awaitServerData: true` (or confirm it's the default) so the refresh sees the new DB value.

Records must exist before files can attach. On **create** pages, show "Save first, then add images" instead of the uploader. For the profile, if the singleton row doesn't exist yet, show "Save your profile first".

## Step 3: Server files
`src/server/uploadthing/utapi.ts` (`import "server-only"`):
- `export const utapi = new UTApi()` (reads `UPLOADTHING_TOKEN`)
- `deleteUploadedFiles(keys: string[])`: no-op for an empty list, dedupe, best-effort, `console.error` the message only.

`src/server/cache.ts`: add `invalidatePortfolioFromRoute()`, which calls `revalidateTag("portfolio", { expire: 0 })`. Use it only where `updateTag` isn't allowed (UploadThing callbacks). Add a comment explaining why both exist.

`src/server/uploadthing/core.ts`: the file router, exporting `type OurFileRouter`.

| Endpoint | Types | Max size | Max count | `.input()` | Writes |
|---|---|---|---|---|---|
| `avatar` | image (jpeg, png, webp, avif) | 2 MB | 1 | none | `profile.avatarUrl/Key` (id 1) |
| `resume` | `application/pdf` | 4 MB | 1 | none | `profile.resumeUrl/Key` |
| `logo` | image (jpeg, png, webp, avif, svg) | 1 MB | 1 | `{ entity: "experience" \| "education", id: uuid }` | `<entity>.logoUrl/Key` |
| `projectCover` | image (jpeg, png, webp, avif) | 4 MB | 1 | `{ id: uuid }` | `project.coverUrl/Key` |
| `projectGallery` | image (jpeg, png, webp, avif) | 4 MB | 8 | `{ id: uuid }` | append to `project.gallery` (total ≤ 8) |
| `skillIcon` | image (png, webp, svg) | 512 KB | 1 | `{ id: uuid }` | `skill.iconUrl/Key` |

Use whichever exact config shape the installed version supports (e.g. route config keys such as `"image/svg+xml"` vs `image`). Verify it in the types. SVGs are only ever rendered through `<img>`/`next/image`, never inlined.

`src/app/api/uploadthing/route.ts`: `export const { GET, POST } = createRouteHandler({ router: ourFileRouter })`.

## Step 4: Server actions for removing and editing files
Add to the matching `src/server/actions/*.ts` (all via `adminAction`, all zod-validated):
- `removeProfileFile({ field: "avatar" | "resume" })`, `removeExperienceLogo(id)`, `removeEducationLogo(id)`, `removeProjectCover(id)`, `removeSkillIcon(id)`. Each sets the url/key to **`null`** in the DB, then deletes the old key from UploadThing after the DB write succeeds.
- `updateProjectGallery(id, items: { key: string; alt?: string }[])`: reorders and edits alt text and removes items. The server **rebuilds the gallery from the current DB row**: every submitted key must already exist in it (no new URLs can be injected this way). The order and `alt` come from the input. Keys missing from the input count as removed and are deleted from UploadThing after the DB write. `alt` is trimmed, max 150 chars.
- **Entity deletes clean up files.** Update the existing `deleteExperience`, `deleteEducation`, `deleteProject` (cover and all gallery keys), and `deleteSkill`: read the keys in the same transaction as the delete (`.returning()` works), then call `deleteUploadedFiles(keys)` after commit.

## Step 5: Client
- `src/lib/uploadthing.ts`: `export const { useUploadThing } = generateReactHelpers<OurFileRouter>()`. Use a **type-only** import of `OurFileRouter`, so no server code reaches the client.
- **Don't** import UploadThing's prebuilt CSS or Tailwind plugin. Build the UI with shadcn components so it matches the admin.

### `src/components/admin/uploads/file-upload.tsx` (client)
Props: `endpoint`, `input?`, `label`, `currentUrl?: string | null`, `kind: "image" | "pdf"`, `hint` (e.g. "PNG, JPG, WebP · max 2 MB"), `onRemove?: () => Promise<ActionResult>`, `disabledReason?: string`.
- A drop zone with drag-over state that is also a real `<input type="file">` behind a labeled button, so it works by keyboard.
- **Client-side pre-check** of type and size against the same limits (export them from a shared `src/lib/upload-limits.ts`, used by both the router and the UI). The server still enforces them.
- Progress bar via `onUploadProgress`. The Replace and Remove buttons are disabled while uploading.
- Preview: images via `next/image` (`sizes` set, `object-contain`); PDF as a link "View current resume" (`target="_blank" rel="noopener noreferrer"`).
- Remove asks for confirmation with an AlertDialog, then toasts, then calls `router.refresh()`.
- Errors: show UploadThing's error message only when it's a user-facing one (size/type/unauthorized); otherwise "Upload failed. Please try again."
- When `disabledReason` is set, show that text instead of the drop zone.

### `src/components/admin/uploads/gallery-manager.tsx` (client)
- Thumbnail grid reusing the dnd-kit pattern from `sortable-list.tsx` (keyboard sensor included), an alt-text input per image, and a remove (×) button per image.
- "Save gallery" calls `updateProjectGallery`. Show an unsaved-changes indicator.
- An "Add images" uploader (endpoint `projectGallery`) that shows remaining slots (`8 - count`) and hides at 8.

### Wire into the forms
Replace every `ImagePlaceholder` with the real uploader, then **delete `image-placeholder.tsx`**:
- Profile: avatar + resume (`disabledReason` if the profile row doesn't exist)
- Experience and education edit pages: logo. Create pages: "Save first, then add a logo".
- Project edit: cover + gallery manager. Create: "Save first".
- Skill edit: icon. Create: "Save first".

The uploader lives **outside** the react-hook-form `<form>` element (a sibling section). Uploads save immediately and must not submit, dirty, or reset the text form.

## Step 6: `next/image` config
In `next.config.ts`, add only an `images.remotePatterns` entry for UploadThing (`protocol: "https"`, `hostname: "*.ufs.sh"`, `pathname: "/f/**"`). Confirm the exact wildcard syntax in the local `image.md` doc. Don't change any other config key.

## Step 7: Storage hygiene page (`/admin/storage`)
Orphans happen: an upload whose callback failed, a reseeded DB, a manual delete. Add:
- A server query (`requireAdmin()` first) that lists all UploadThing files (paginate if the API does) and collects every key referenced in the DB (profile avatar/resume, all logos, covers, gallery keys, icons). Orphans are files not referenced **and** uploaded more than 1 hour ago (so in-flight uploads are safe).
- The page shows usage info (if `UTApi` offers it), counts, and the orphan list (name, size, uploaded at).
- A `deleteOrphanedFiles()` action recomputes the orphan set **on the server** (never trust a client list), deletes them, and returns the count.
- A "Storage" link in the admin nav.

## Step 8: Security checklist (implement all of it)
- Every UploadThing route's middleware calls `requireAdmin()` and verifies that the target record exists. Every remove/gallery action uses `adminAction`.
- The DB only ever stores URLs that came from UploadThing's server callback. No action accepts a URL from the client.
- `UTApi` and `UPLOADTHING_TOKEN` stay server-only (`import "server-only"`). The client imports only types from the router.
- File type and size limits are enforced on the server (router config), with the client check as UX only.
- Old files are deleted **after** the DB commit (never before), so a failed DB write never loses the current file.
- No secrets or tokens in logs or client bundles. Run `pnpm run build`, then grep `.next/static` for `UPLOADTHING_TOKEN` and the `sk_live` prefix; there must be no matches.

## Constraints
- pnpm only. **No DB migrations** (all columns exist). If you think one is needed, stop and ask.
- Don't modify auth, `AGENTS.md`, or unrelated config. Don't add Phase 5 caching (`"use cache"`/`cacheTag` on public queries).
- `scripts/seed.ts` stays as it is (seeded rows have null images).
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go, especially the UploadThing API facts from Step 0.2.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. `pnpm run db:generate` reports no changes.
2. No token in client output (the grep check from Step 8).
3. Logged out: `POST /api/uploadthing` for any endpoint is rejected (the middleware throws Unauthorized). Verify with a request (e.g. `curl`) or by uploading from a signed-out browser session, and report which.
4. Upload avatar → it appears after the refresh; the DB has `avatar_url` + `avatar_key`. **Replace** it → the old file is gone from the UploadThing dashboard, the new one is stored. **Remove** → DB columns are `null`, the file is deleted.
5. Resume PDF upload, "View current resume" link, and remove all work. A non-PDF is rejected with a clear message.
6. Logo upload works on an experience edit page and an education edit page. Create pages show "Save first".
7. Project: cover upload. Upload 3 gallery images **in one selection**, and all 3 are present (proves the atomic append). Reorder plus alt text, then save, persists. Remove one → it's deleted from UploadThing. Trying to exceed 8 total is blocked.
8. Skill icon upload (PNG or SVG) works. An oversized file is rejected client-side **and** server-side (bypass the client check temporarily to prove it, then revert).
9. Deleting a project with a cover and gallery removes those files from UploadThing.
10. `/admin/storage` lists usage. After uploading a file and then deleting its row directly in `db:studio`, the file shows as an orphan after the age threshold (or temporarily lower the threshold to test, then restore it), and "Delete orphans" removes it.
11. Uploading doesn't reset or dirty the text form on the same page. Keyboard-only: the file picker opens with Enter/Space.

Items 3–11 need a browser or the UploadThing dashboard. Give the owner exact steps for anything you can't run yourself, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 4`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 4 uploads with uploadthing` (never `.env.local`). Don't start Phase 5.
