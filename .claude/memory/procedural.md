# Procedural Memory (how-tos & gotchas)

Cap: 100 lines. Format: [README.md](README.md) §2.

## Next.js 16.5
- [imp:5|seen:2|last:P2|date:2026-12-03|type:gotcha] Read local docs before writing Next code: `node_modules/next/dist/docs/app/...`. pnpm symlinks `node_modules/next`; if a path fails, Glob `**/next/dist/docs/**/<name>.md`.
- [imp:5|seen:1|last:P2|date:2026-12-03|type:gotcha] With `cacheComponents: true`, reading cookies or the session is dynamic and must render inside `<Suspense>`, or the build fails. Guide: `app/guides/authentication-with-cache-components.md`.
- [imp:4|seen:2|last:P3|date:2026-12-03|type:gotcha] `revalidateTag(tag, profile)` needs a 2nd arg (`"max"` recommended); the 1-arg form is deprecated. `updateTag` (next/cache) works only in Server Actions, gives read-your-own-writes and re-renders the current route; `refresh()` reruns dynamic work without invalidating tags.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] zod v4 forbids `.omit/.pick/.partial` on refined object schemas. Keep a base object, then build full and form schemas by refining the base.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `proxy.ts` replaces `middleware.ts` in Next 16. Use it only for optimistic checks, never as the auth boundary.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `params` and `searchParams` are Promises; `await` them.

## Environment & tooling
- [imp:5|seen:1|last:P2|date:2026-12-03|type:gotcha] Never read `.env.local` values. Check which keys exist with `grep -oE '^[A-Z_]+=' .env.local`. Append new keys; never overwrite the file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] `.gitignore` ignores `.env*`; `!.env.example` re-includes the example file.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:gotcha] Scripts in `scripts/` (seed etc.) must not import `src/db/index.ts` (it imports `server-only`, which throws outside Next). Build a local Drizzle client and load env with `loadEnvConfig` from `@next/env`.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:gotcha] `pnpm-workspace.yaml` has a minimum release age. If `pnpm add` blocks a too-new package, stop and ask the owner; don't add exclusions yourself.
- [imp:3|seen:1|last:P2|date:2026-12-03|type:gotcha] If `node_modules/next` seems missing, the install is broken. Run `pnpm install`; don't hand-patch.
