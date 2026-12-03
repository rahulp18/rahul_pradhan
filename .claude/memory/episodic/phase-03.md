# Episode P3: Admin Dashboard (2026-12-03)

**Status:** Done, committed as `6ecef3e` (with `0720df9` for the admin management features). Written retroactively during P4 consolidation from remaining memory entries; the P3 browser-check outcome was not recorded.

**Built** (spec: `prompt/phase-3.md`)
- Admin CRUD for profile, experience, education, projects, skills, certifications, achievements and the 6 guide scripts, via server actions guarded by `requireAdmin()`.

**Problems and fixes** (now in procedural)
- Drizzle `.set()` ignoring undefined led to `fillNull`; duplicated form field ids on `/admin/guide` led to `useId()` ids; dev hot reload leaked pg Pools, so the Pool is kept on `globalThis`.
- zod v4 refine limits and `updateTag`/`refresh` behaviour learned.

**Open**
- Possible 404 flash when deleting from an `[id]` page (unconfirmed in a browser).
