# Working Memory (short-term)

New observations go here first. Format and rules: [README.md](README.md) §2–§4.
Consolidated by `/consolidate` (memory-keeper agent). Soft limit 20, hard limit 30 entries.

<!-- entries below this line -->
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] `src/db/index.ts` stores the pg Pool on `globalThis.pgPool` (non-production) so dev hot reloads don't leak connections. Why: each reload otherwise opens a new Pool.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] Drizzle `.set()` ignores `undefined`, and form schemas turn "" into undefined, so update actions must pass data through `fillNull(data, optionalKeys)` (in `src/server/actions/_lib.ts`) or optional fields can never be cleared. Why: cleared fields silently kept old values.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] Admin form field ids use `useId()` + field name (`src/components/admin/fields.tsx`); name-only ids collided when `/admin/guide` renders 6 forms with the same schema. Why: labels and aria-describedby pointed at the wrong station.
- [imp:4|seen:1|last:P3|date:2026-12-03|type:gotcha] `updateTag` in a Server Action re-renders the current route, so deleting from an `[id]` edit page may hit `notFound()` (possible 404 flash) before `router.push`. Unconfirmed in a browser. Why: the page re-runs `getX(id)` after the row is gone.
- [imp:4|seen:1|last:P4|date:2026-12-03|type:decision] Upload design: persist url/key in UploadThing `onUploadComplete` (server), never from a client-sent URL. Old file is deleted after the DB commit, gallery appends atomically in SQL, and records must exist before files can attach. Why: removes URL injection, avoids losing files on a failed write, survives concurrent multi-file callbacks.
- [imp:4|seen:1|last:P4|date:2026-12-03|type:gotcha] `updateTag` can't run in UploadThing callbacks or route handlers; use `revalidateTag("portfolio", { expire: 0 })` there (`invalidatePortfolioFromRoute`).
