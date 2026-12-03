# Semantic Memory (long-term facts & decisions)

Cap: 150 lines. Format: [README.md](README.md) §2.

## Owner preferences
- [imp:5|seen:2|last:P2|date:2026-12-03|type:preference] Build one phase per session from `prompt/phase-N.md`; never jump ahead. Why: the owner wants to understand and control progress.
- [imp:5|seen:1|last:P1|date:2026-12-03|type:preference] Discuss and plan before writing code on anything non-trivial. Why: the owner explicitly asked to "understand and discuss before any code".
- [imp:4|seen:1|last:P2|date:2026-12-03|type:preference] Phase prompts are written for Sonnet 5.5 and must be explicit enough to run "without any mistake": exact files, steps, constraints, and a definition of done.
- [imp:5|seen:2|last:P5|date:2026-12-03|type:preference] Standing requirement for Phases 5-12 (especially public pages in Phase 7): modern, polished UI with better UX and better forms (clear hierarchy, spacing, cards/sections, sticky save bar, inline validation, helpful empty/loading states, good mobile and dark mode). Why: the owner said the Phase 3/4 admin looked "too basic"; a design pass (sticky save bar, card forms, sticky header/sidebar, dropzone polish) followed.

## Stack & architecture
- [imp:5|seen:2|last:P2|date:2026-12-03|type:fact] Next.js 16.5 App Router under `src/app`, React 19.3, TS strict, Tailwind 4, `cacheComponents: true`, alias `@/*` → `./src/*`.
- [imp:5|seen:2|last:P2|date:2026-12-03|type:decision] Package manager is pnpm 11 (`pnpm-lock.yaml`). Never `npm install`/`npx`; use `pnpm add` / `pnpm dlx`. Why: the owner switched; npm would recreate `package-lock.json`.
- [imp:4|seen:2|last:P2|date:2026-12-03|type:decision] DB: Neon Postgres + Drizzle via node-postgres (`pg` Pool + `drizzle-orm/node-postgres`, `casing: "snake_case"`), migrations in `drizzle/` (use migrate, not push). Why: `db.transaction` is needed and neon-http lacks it (switched in P2; replaced the neon-http choice).
- [imp:4|seen:1|last:P1|date:2026-12-03|type:fact] Content tables: profile (singleton id=1), experience, education, project, skill, certification, achievement, guide_script (one row per station). Every image field has `...Url` + `...Key` (UploadThing).
- [imp:4|seen:1|last:P1|date:2026-12-03|type:fact] Stations enum: about, experience, education, projects, skills, contact.
- [imp:4|seen:1|last:P2|date:2026-12-03|type:decision] Auth: Auth.js v5 (`next-auth@beta`) + Drizzle adapter, GitHub/Google OAuth, only `ADMIN_EMAIL` allowed, database sessions. Why: one owner; revocation by deleting session rows.
- [imp:5|seen:2|last:P2|date:2026-12-03|type:contract] Every server action and UploadThing route must call `requireAdmin()` (in `src/server/auth/guards.ts`, throws `UnauthorizedError`; pages use `requireAdminPage`). Layout guards alone are not enough.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:decision] UI kit: shadcn (style base-nova on `@base-ui/react`), `cn` from the official `cn` package. Don't replace it with clsx/tailwind-merge.
- [imp:4|seen:2|last:P4|date:2026-12-03|type:decision] Uploads: UploadThing; store `url` + `key`, persisted in the server `onUploadComplete`, never from a client-sent URL. Old file deleted after the DB commit; gallery appends atomically in SQL; records must exist before files attach. Why: removes URL injection, avoids losing files on a failed write, survives concurrent multi-file callbacks.
- [imp:4|seen:1|last:P4|date:2026-12-03|type:fact] UploadThing 7.7.4: `.input()` takes Standard Schema (zod v4 ok); `awaitServerData` on by default; file URL field `ufsUrl`; UTApi `deleteFiles` (`deletedCount`), `listFiles({limit,offset})`, `getUsageInfo`. Env var name `UPLOADTHING_TOKEN`. Phase 4 (`prompt/phase-4.md`) committed as "feat: phase 4 uploads with uploadthing".
- [imp:4|seen:1|last:P1|date:2026-12-03|type:decision] 3D: React Three Fiber + drei; CC0 rigged GLB robot + Mixamo clips; GSAP camera rails; zustand tour state. A "Skip tour" classic 2D view at `/classic` doubles as the SEO/accessibility fallback.
- [imp:4|seen:1|last:P1|date:2026-12-03|type:decision] Theme follows the visitor's device local time (dawn/morning/afternoon/evening/night) with a manual override saved in localStorage; a no-flash inline script sets `data-phase`.
- [imp:4|seen:2|last:P5|date:2026-12-03|type:contract] Public data leaves the server only via `getPublicPortfolio`/`getPublicProjectBySlug`/`getPublicProjectSlugs` (`src/db/queries.ts`, `"use cache"` + `cacheTag("portfolio")`), mapped by pure DTOs in `src/db/dto.ts`: no `*Key`, timestamps or phone. Phases 7+ must not query tables directly for public pages. Admin writes invalidate the tag (35 call sites audited in P5). Why: Phase 8 serializes this data into the client 3D scene, so nothing private may be in the props.
