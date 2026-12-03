# Phase 1 Prompt: Project Foundation & Database

> Copy everything below this line into a new Claude Code session (Sonnet 5.5).

---

You are a senior full-stack engineer working in an existing Next.js project at `d:\learnings\rahul_pradhan` (Windows, Node 22, npm). This is **Phase 1 of 12** of a personal portfolio website (see `prompt/phases.md` for the full roadmap). Do **only** Phase 1. Do not start auth, admin UI, uploads, theming, or 3D work. Later phases cover them.

## Goal of this phase
Set up the folder structure, connect a Postgres database (Neon) with Drizzle ORM, define the complete resume data schema, run the first migration, seed realistic sample data, and expose typed read helpers. At the end, `npm run build` must pass and the database must contain seeded data.

## Product context (so the schema is right)
- This is a single-owner portfolio. The owner edits all content later through an admin dashboard (Phase 3). Visitors only read.
- Content mirrors a resume: profile, experience, education, projects, skills, certifications, achievements.
- A 3D robot "tour guide" (Phase 9) walks visitors to 6 **stations**: `about`, `experience`, `education`, `projects`, `skills`, `contact`. The `guide_script` table stores the lines the robot says at each station.
- Images will be uploaded with UploadThing in Phase 4. UploadThing returns a `url` and a `key`, so **every image field needs both a `...Url` and a `...Key` column now**. This avoids a migration later.
- Lists are drag-reordered in the admin later, so every list table has an integer `sortOrder`.

## Current state of the repo (verified)
- Next.js **16.5.0**, React 19.3, Tailwind 4, TypeScript strict. `next.config.ts` has `cacheComponents: true`. Do not change `next.config.ts` in this phase.
- The App Router lives at the root: `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `app/favicon.ico`.
- `tsconfig.json` has `"paths": { "@/*": ["./*"] }`.
- `.gitignore` contains `.env*`, which also ignores `.env.example`. That needs fixing (see Step 3).
- `AGENTS.md` warns: **this Next.js version has breaking changes compared with your training data.** Read the relevant docs in `node_modules/next/dist/docs/` before writing Next-specific code. Do not edit or delete `AGENTS.md`.

## Step 0: Read before coding (required)
Read these local docs first and follow them over your memory:
- `node_modules/next/dist/docs/app/api-reference/file-conventions/src-folder.md`
- `node_modules/next/dist/docs/app/guides/environment-variables.md` (especially loading env with `@next/env` outside Next.js)
- `node_modules/next/dist/docs/app/api-reference/directives/use-cache.md` (just to be aware; **no caching in this phase**)

Also check the installed versions' docs/README for `drizzle-orm` and `drizzle-kit` after installing, because the APIs (e.g. the `pgTable` third-argument syntax, `check`, `index`) changed between versions. Use the **array-returning** third-argument form: `(t) => [index(...).on(...)]`.

## Step 1: Move to a `src/` folder
1. Move `app/` to `src/app/`. Keep the files unchanged.
2. Update `tsconfig.json` paths to `"@/*": ["./src/*"]`.
3. Create these empty-but-tracked folders, each with a `.gitkeep`, for later phases: `src/server/`, `src/three/`, `src/theme/`, `src/store/`, `src/components/`, `src/lib/`.
4. Create `src/db/` (filled in below) and `scripts/` at the repo root.

## Step 2: Install dependencies
Use exact latest stable versions (no `^` drift concerns, just normal `npm install`):
```
npm install drizzle-orm @neondatabase/serverless zod server-only
npm install -D drizzle-kit tsx
```
Do **not** install `dotenv`. Load env with `@next/env` (`loadEnvConfig`), which ships with Next.

## Step 3: Environment variables
1. Edit `.gitignore`: keep `.env*` ignored, but add a line `!.env.example` right after it so the example file is committed.
2. Create `.env.example`:
   ```
   # Neon Postgres connection string (pooled). Get it from the Neon dashboard → Connection Details.
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require"
   ```
3. Check whether `.env.local` exists and contains `DATABASE_URL`. **If not, stop and ask the user** to create a free Neon project at https://neon.tech and paste the connection string into `.env.local`. Do not invent a URL or continue to the migration steps without it. Never print the secret value in output.
4. Create `src/lib/env.ts`: a zod schema that validates `DATABASE_URL` (non-empty string starting with `postgres`) and exports a typed `env` object. Import `server-only` at the top. If validation fails, throw an error naming the missing variable (but not its value).

## Step 4: Drizzle setup
### `drizzle.config.ts` (repo root)
- Call `loadEnvConfig(process.cwd())` from `@next/env` at the top so `.env.local` is loaded.
- `defineConfig({ dialect: "postgresql", schema: "./src/db/schema.ts", out: "./drizzle", dbCredentials: { url: process.env.DATABASE_URL! }, strict: true, verbose: true })`.

### `src/db/index.ts`
- `import "server-only"`.
- Use the **Neon HTTP driver**: `neon(env.DATABASE_URL)` + `drizzle({ client, schema, casing: "snake_case" })` from `drizzle-orm/neon-http`.
- Export `db` and `type DB`.
- With `casing: "snake_case"` you can write camelCase TS keys and Drizzle maps them to snake_case columns. Use the same `casing` option in `drizzle.config.ts` too.

## Step 5: Schema (`src/db/schema.ts`)
Use `pgTable`, `pgEnum`, `uuid().primaryKey().defaultRandom()`, `text`, `varchar`, `integer`, `boolean`, `date` (mode `"string"`), `timestamp` (`withTimezone: true`), `jsonb`, arrays via `.array()`.

**Shared columns**: define a reusable `timestamps` object: `createdAt` (default now, not null), `updatedAt` (default now, not null, `.$onUpdate(() => new Date())`). Spread it into every table.

### Enums
- `station`: `about | experience | education | projects | skills | contact`
- `skillCategory`: `language | frontend | backend | database | devops | cloud | tools | other`
- `employmentType`: `full_time | part_time | contract | internship | freelance`

### Tables
1. **`profile`** (singleton: exactly one row)
   - `id integer` PK, default `1`, with a `check` constraint `id = 1`
   - `fullName` varchar(120) not null, `headline` varchar(200) not null, `bio` text not null (markdown)
   - `location` varchar(120), `email` varchar(200) not null, `phone` varchar(40)
   - `avatarUrl` text, `avatarKey` text
   - `resumeUrl` text, `resumeKey` text
   - `socials` jsonb typed with `.$type<{ github?: string; linkedin?: string; twitter?: string; website?: string; [k: string]: string | undefined }>()`, not null, default `{}`
   - `availableForWork` boolean not null default false
   - timestamps
2. **`experience`**
   - `id` uuid PK; `company` varchar(150) not null; `role` varchar(150) not null; `employmentType` enum not null default `full_time`
   - `location` varchar(120); `isRemote` boolean not null default false
   - `companyUrl` text; `logoUrl` text; `logoKey` text
   - `startDate` date not null; `endDate` date (null = present)
   - `description` text (markdown); `highlights` text[] not null default `[]`; `techStack` text[] not null default `[]`
   - `sortOrder` integer not null default 0; timestamps
   - index on `sortOrder`
3. **`education`**
   - `id` uuid PK; `institution` varchar(200) not null; `degree` varchar(150) not null; `fieldOfStudy` varchar(150)
   - `location` varchar(120); `logoUrl`, `logoKey` text
   - `startDate` date not null; `endDate` date; `grade` varchar(50); `description` text
   - `sortOrder`, timestamps, index on `sortOrder`
4. **`project`**
   - `id` uuid PK; `title` varchar(150) not null; `slug` varchar(160) not null **unique**
   - `summary` varchar(300) not null; `description` text (markdown)
   - `coverUrl`, `coverKey` text
   - `gallery` jsonb `.$type<{ url: string; key: string; alt?: string }[]>()` not null default `[]`
   - `techStack` text[] not null default `[]`; `repoUrl` text; `liveUrl` text
   - `featured` boolean not null default false; `startDate` date; `endDate` date
   - `sortOrder`, timestamps; index on `sortOrder`, index on `featured`
5. **`skill`**
   - `id` uuid PK; `name` varchar(80) not null; `category` enum not null
   - `level` integer not null default 3 with `check` between 1 and 5
   - `iconUrl`, `iconKey` text; `sortOrder`, timestamps
   - unique constraint on (`name`, `category`)
6. **`certification`**
   - `id` uuid PK; `name` varchar(200) not null; `issuer` varchar(150) not null
   - `issueDate` date; `expiryDate` date; `credentialId` varchar(150); `credentialUrl` text
   - `sortOrder`, timestamps
7. **`achievement`**
   - `id` uuid PK; `title` varchar(200) not null; `description` text; `date` date; `url` text
   - `sortOrder`, timestamps
8. **`guideScript`** (table name `guide_script`)
   - `id` uuid PK; `station` enum not null **unique**
   - `title` varchar(100) not null (label on the option chip, e.g. "My Experience")
   - `lines` text[] not null default `[]` (what the robot says, in order)
   - `sortOrder`, timestamps

At the bottom, export inferred types for every table: `export type Profile = typeof profile.$inferSelect; export type NewProfile = typeof profile.$inferInsert;` and so on for all eight.

Do **not** add Auth.js tables (`user`, `account`, `session`, `verificationToken`). That is Phase 2.

## Step 6: Validation schemas (`src/db/validators.ts`)
Use `zod` to write insert/update schemas for each table, to be reused by admin forms and server actions in Phase 3. Rules:
- Trim strings and enforce the same max lengths as the DB.
- Validate URLs with `z.url()` (zod v4) where a field is a URL, and allow empty or undefined for optional ones.
- Dates are `YYYY-MM-DD` strings. Add a `.refine` so `endDate >= startDate` when both are present (experience, education, project).
- `slug` regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- `level` int 1–5.
- Export both the schemas and their `z.infer` types.

If the installed zod is v4, use v4 APIs (`z.url()`, `z.email()`). Check `node_modules/zod/package.json` to confirm the version.

## Step 7: Read helpers (`src/db/queries.ts`)
- `import "server-only"`.
- Plain async functions. **No `"use cache"`, no `cacheTag`** yet (Phase 5 adds caching).
- `getProfile()`: returns `Profile | null`
- `getExperiences()`, `getEducation()`, `getProjects()`, `getSkills()`, `getCertifications()`, `getAchievements()`, `getGuideScripts()`: all ordered by `sortOrder` ascending, then `createdAt` ascending
- `getFeaturedProjects()`; `getProjectBySlug(slug: string)` returns `Project | null`
- `getSkillsGroupedByCategory()` returns `Record<SkillCategory, Skill[]>`
- `getPortfolio()` runs all of the above in parallel with `Promise.all` and returns one typed object `Portfolio`. Export the `Portfolio` type.

## Step 8: Migrations & scripts
Add these to `package.json` `scripts` (keep the existing ones):
```
"db:generate": "drizzle-kit generate",
"db:migrate": "drizzle-kit migrate",
"db:push": "drizzle-kit push",
"db:studio": "drizzle-kit studio",
"db:seed": "tsx scripts/seed.ts",
"typecheck": "tsc --noEmit"
```
Then run `npm run db:generate` and `npm run db:migrate`. Commit the generated `drizzle/` folder (SQL + meta). **Use migrations, not `db:push`**, for this phase.

## Step 9: Seed script (`scripts/seed.ts`)
- First line: `loadEnvConfig(process.cwd())` from `@next/env`.
- **Do not import `src/db/index.ts`**, because it imports `server-only`, which throws outside Next. Create its own client in the script with `neon` + `drizzle` and import only `schema.ts` (which must stay free of `server-only`).
- Make it **idempotent**: delete from all content tables in child-safe order, then insert. Neon HTTP has no interactive transactions, so run the inserts sequentially and log progress.
- Seed realistic placeholder data for a software engineer named **"Rahul Pradhan"**, marked clearly as placeholder (e.g. bio ends with "(placeholder, edit in admin)"). Use `example.com` for the email. Do not use any real personal email or phone.
  - 1 profile, 3 experiences (one current with `endDate: null`), 2 education, 4 projects (2 featured, unique slugs), ~15 skills across categories, 2 certifications, 2 achievements
  - **All 6 `guide_script` rows**, one per station, each with 2–3 friendly tour-guide lines (e.g. about: "Hi! I'm Rahul's guide. Let me show you around.")
  - Leave image `Url`/`Key` fields null
- At the end, print a count per table and exit with code 0. On error, print the message and exit with code 1.
- Run `npm run db:seed` and confirm the counts.

## Step 10: Keep the app building
- Do not build any UI in this phase. Leave `src/app/page.tsx` as is.
- Make sure nothing client-side imports `src/db/*`.

## Constraints & conventions
- TypeScript strict, no `any`. Use named exports (except where Next requires a default export).
- Never log or commit secrets. `.env.local` must stay gitignored.
- Don't add packages beyond the ones listed without stating why.
- Don't change `next.config.ts`, `AGENTS.md`, `eslint.config.mjs`, or the Tailwind setup.
- If a command fails, read the error, fix the root cause, and re-run. Don't skip a step or weaken a check to make it pass.
- On Windows, run the npm scripts as written. Don't rely on Unix-only shell syntax in `package.json`.

## Expected file tree after this phase
```
drizzle/                     # generated migrations (committed)
drizzle.config.ts
scripts/seed.ts
src/
  app/ (moved from root: layout.tsx, page.tsx, globals.css, favicon.ico)
  components/.gitkeep
  db/index.ts
  db/schema.ts
  db/queries.ts
  db/validators.ts
  lib/env.ts
  lib/.gitkeep (optional)
  server/.gitkeep
  store/.gitkeep
  theme/.gitkeep
  three/.gitkeep
.env.example
.env.local                   # not committed
```

## Definition of done: verify every item and report the results
1. `npm run typecheck`: 0 errors
2. `npm run lint`: 0 errors
3. `npm run build`: succeeds
4. `npm run db:migrate`: applied, with no pending changes (`npm run db:generate` afterwards reports nothing new)
5. `npm run db:seed`: prints counts: profile 1, experience 3, education 2, project 4, skill ~15, certification 2, achievement 2, guide_script 6
6. Running `npm run db:seed` a **second time** gives the same counts (idempotent)
7. `npm run dev` still serves the default page at http://localhost:3000 with no errors
8. `git status` shows `.env.example` tracked and `.env.local` **not** tracked

Finish with a short summary: files created or changed, commands run with their results, and anything the user must do manually (e.g. adding `DATABASE_URL`). Do not start Phase 2.
