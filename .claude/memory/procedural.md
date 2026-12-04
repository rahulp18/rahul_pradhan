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

## Public pages, theme & 3D (P6-P9)
- [imp:4|seen:1|last:P6|date:2026-12-03|type:gotcha] Theme under cacheComponents: plain `<script dangerouslySetInnerHTML>` in the server-layout `<head>` + `suppressHydrationWarning` on `<html>` works with static `/`. Dev Strict Mode can reset `<html>` attrs, so provider `refresh()` re-applies them in a layout effect. Transition rules go in `@layer base` under `html.theme-ready` so utilities still win.
- [imp:4|seen:1|last:P7|date:2026-12-03|type:gotcha] `generateStaticParams` must not return [] under Cache Components: `/projects/[slug]` returns a sentinel slug when the DB is empty and `notFound()`s it. `dynamicParams` is unavailable; unknown slugs give HTTP 200 + 404 UI + `noindex` (soft 404, accepted; a true 404 needs Proxy).
- [imp:4|seen:1|last:P7|date:2026-12-03|type:gotcha] `sitemap.ts` needs `"use cache"` + `cacheLife("max")` to stay static; use `generatedAt`, not `new Date()`. `/projects/[slug]/opengraph-image` builds dynamic, text-only card.
- [imp:4|seen:1|last:P8|date:2026-12-03|type:gotcha] three 0.187 removed `PCFSoftShadowMap`: use R3F `shadows="percentage"`. R3F 9.8.2 logs a `THREE.Clock deprecated` warning (upstream, ignore). R3F doesn't forward React context into `<Canvas>`: read the theme store via `getSnapshot()` in `useFrame` and use `LiveThemeContext` inside the Canvas. Don't mutate a `useMemo` object in `useFrame` (compiler lint): use JSX + refs.
- [imp:4|seen:1|last:P8|date:2026-12-03|type:gotcha] drei `<Html>` in the default target threw `removeChild` on tour unmount: pass `portal={labelPortal}` (`src/three/label-portal.ts`). The zustand tour store is a module singleton: `reset()` on TourExperience mount/cleanup. drei `<Text>` fetches a CDN font (labels are `<Html>` chips); drei `<Stars>` has no opacity (own `Points`).
- [imp:4|seen:1|last:P9|date:2026-12-03|type:gotcha] React-compiler lint rejects mutating hook args/returns inside hooks/useFrame: put imperative three mutations in plain functions (`src/three/robot/three-ops.ts`). `useFrame` order = registration order: mixer -> mover -> head look -> anchor; no positive priorities (they stop R3F auto-render). Replace `useGLTF.preload` with a `fetch` cache warm (rejection leaves an unhandled promise).
- [imp:4|seen:1|last:P9|date:2026-12-03|type:gotcha] Head look is additive only while a mixer rewrites the bone each frame; the no-mixer fallback must pass `restoreHeadBase` or the head spins. Speech bubble: keep Continue mounted across lines (key only the typed text) and ONE persistent sr-only live region outside the visibility-toggled wrapper. Walk profile: `peakSpeed = L/(walkSeconds - ramp)`, `ramp = min(0.35, walkSeconds/2)` so short retargets never go backwards.
- [imp:4|seen:1|last:P9|date:2026-12-03|type:gotcha] Stations camera was too close for a 1.8 m robot: `CAMERA_DISTANCE` 6.2 -> 8.6 (accepted by owner), height 3.0, side shift 2.8.
- [imp:3|seen:1|last:P9|date:2026-12-03|type:gotcha] Verify 3D headlessly: Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader` driven over CDP (node 22 global WebSocket) against `next start`; `Network.setBlockedURLs` simulates a failed GLB, `Emulation.setEmulatedMedia` reduced motion. pnpm add may leave `msgpackr-extract: set this to true or false` in `pnpm-workspace.yaml`: set false.

## Environment & tooling
- [imp:5|seen:1|last:P2|date:2026-12-03|type:gotcha] Never read `.env.local` values. Check which keys exist with `grep -oE '^[A-Z_]+=' .env.local`. Append new keys; never overwrite the file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] `.gitignore` ignores `.env*`; `!.env.example` re-includes the example file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] Scripts in `scripts/` (seed etc.) must not import `src/db/index.ts` (it imports `server-only`, which throws outside Next). Build a local Drizzle client and load env with `loadEnvConfig` from `@next/env`.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `pnpm-workspace.yaml` has a minimum release age. If `pnpm add` blocks a too-new package, stop and ask the owner; don't add exclusions yourself.
