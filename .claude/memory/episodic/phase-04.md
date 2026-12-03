# Episode P4: Image & File Uploads, UploadThing (2026-12-03)

**Status:** Built and about to be committed as "feat: phase 4 uploads with uploadthing". Phase 3 was committed as `6ecef3e`. Committed as `d845729`. Browser/dashboard checks were all confirmed passed by the owner before P5 started.

**Built** (spec: `prompt/phase-4.md`)
- UploadThing routes under `src/app/api/uploadthing/` and `src/server/uploadthing/`, upload components in `src/components/admin/uploads/`, a storage admin page with a delete-orphans action, shared limits in `src/lib/upload-limits.ts`.
- Image fields on profile, experience, education, project and skill forms. Placeholder component removed.

**Key decisions** (all in semantic/procedural)
- Server-side persistence in `onUploadComplete`, delete old file after DB commit, atomic gallery append (semantic "Uploads").
- Image-only writes must not bump `updatedAt` (forms remount); SVG needs `unoptimized`; cache invalidation from routes uses `revalidateTag` with `expire: 0`.

**Verification**
- typecheck, lint, build pass; `db:generate` reports no changes; no token in the client bundle; signed-out upload is rejected (HTTP 500 with "Unauthorized", not 401).
- phase-verifier: items 1-3 pass; items 4-11 (browser/dashboard) later confirmed passing by the owner.
- code-reviewer found 2 important issues (SVG with next/image; uploads bumping `updatedAt` and remounting forms), both fixed, plus nits partly fixed.

**Owner feedback: standing requirement**
- After the review the owner said the admin UI is too basic and wants a modern design with better UX and forms. A design pass was applied (sticky save bar, card forms, sticky header/sidebar, dropzone polish).
- This applies to Phases 5-12, especially the public pages in Phase 7 (see semantic preference).

**Minor notes**
- `pnpm add` may insert a `msgpackr-extract` placeholder into `pnpm-workspace.yaml`; revert it (owner rule: don't edit that file).

**Left over / next**
- Resolved: owner browser checks passed. Phase 5 followed (`prompt/phase-5.md`).
