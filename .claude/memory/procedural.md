# Procedural Memory (how-tos & gotchas)

Cap: 100 lines. Format: [README.md](README.md) §2.

## Next.js 16.5
- [imp:5|seen:2|last:P2|date:2026-12-03|type:gotcha] Read local docs before writing Next code: `node_modules/next/dist/docs/app/...`. pnpm symlinks `node_modules/next`; if a path fails, Glob `**/next/dist/docs/**/<name>.md`.
- [imp:5|seen:1|last:P2|date:2026-12-03|type:gotcha] With `cacheComponents: true`, reading cookies or the session is dynamic and must render inside `<Suspense>`, or the build fails. Guide: `app/guides/authentication-with-cache-components.md`.
- [imp:4|seen:4|last:P5|date:2026-12-03|type:gotcha] `revalidateTag(tag, profile)` needs a 2nd arg (`"max"` recommended); the 1-arg form is deprecated. `updateTag` (next/cache) works only in Server Actions, gives read-your-own-writes and re-renders the current route; `refresh()` reruns dynamic work without invalidating tags. In UploadThing callbacks and route handlers `updateTag` can't run: use `revalidateTag("portfolio", { expire: 0 })` (`invalidatePortfolioFromRoute`).
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] `updateTag` re-renders the current route, so deleting from an `[id]` edit page may hit `notFound()` (possible 404 flash) before `router.push`. Unconfirmed in a browser. Why: the page re-runs `getX(id)` after the row is gone.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] zod v4 forbids `.omit/.pick/.partial` on refined object schemas. Keep a base object, then build full and form schemas by refining the base.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `proxy.ts` replaces `middleware.ts` in Next 16. Use it only for optimistic checks, never as the auth boundary.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `params` and `searchParams` are Promises; `await` them.

- [imp:4|seen:1|last:P5|date:2026-12-03|type:gotcha] With cacheComponents, `"use cache"` DB reads run during `next build`, so DATABASE_URL must exist at build time; `/` then builds static (30d/1y). `new Date()` inside `"use cache"` is fine. The in-memory runtime cache may not persist or coordinate tags across serverless instances (cacheHandlers.md "Distributed Tag Coordination"); re-verify on the real host in P12.
- [imp:4|seen:1|last:P5|date:2026-12-03|type:gotcha] `next/image` `priority` is deprecated in Next 16; use `preload`. Why: local docs mark it deprecated.

## Database, admin forms & uploads
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] `src/db/index.ts` stores the pg Pool on `globalThis.pgPool` (non-production) so dev hot reloads don't leak connections. Why: each reload otherwise opens a new Pool.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] Drizzle `.set()` ignores `undefined`, and form schemas turn "" into undefined, so update actions must pass data through `fillNull(data, optionalKeys)` (`src/server/actions/_lib.ts`). Why: otherwise optional fields can never be cleared.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] Admin form field ids use `useId()` + field name (`src/components/admin/fields.tsx`); name-only ids collided when `/admin/guide` renders 6 forms with one schema.
- [imp:4|seen:1|last:P4|date:2026-12-03|type:gotcha] `updatedAt` has `$onUpdate` and admin forms are keyed on it. Image-only writes (upload, remove, gallery save) must set `updatedAt: sql\`${table.updatedAt}\``, or the form remounts and drops unsaved text.
- [imp:4|seen:1|last:P4|date:2026-12-03|type:gotcha] UploadThing URLs (`*.ufs.sh/f/<key>`) have no extension, so `next/image` won't skip the optimizer for SVG (400; dangerouslyAllowSVG off). Use `unoptimized` for SVG-capable images, including public pages in Phase 7.

## Environment & tooling
- [imp:5|seen:1|last:P2|date:2026-12-03|type:gotcha] Never read `.env.local` values. Check which keys exist with `grep -oE '^[A-Z_]+=' .env.local`. Append new keys; never overwrite the file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] `.gitignore` ignores `.env*`; `!.env.example` re-includes the example file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] Scripts in `scripts/` (seed etc.) must not import `src/db/index.ts` (it imports `server-only`, which throws outside Next). Build a local Drizzle client and load env with `loadEnvConfig` from `@next/env`.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `pnpm-workspace.yaml` has a minimum release age. If `pnpm add` blocks a too-new package, stop and ask the owner; don't add exclusions yourself.
