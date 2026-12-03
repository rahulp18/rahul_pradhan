# Phase 2 Prompt: Authentication (Single Admin)

> Copy everything below this line into a new Claude Code session (Sonnet 5.5).

---

You are a senior full-stack engineer working in an existing Next.js project at `d:\learnings\rahul_pradhan` (Windows, Node 22, pnpm 11). This is **Phase 2 of 12** of a personal portfolio website (roadmap: `prompt/phases.md`; previous phase: `prompt/phase-1.md`). Do **only** Phase 2. Do not build the admin CRUD forms (Phase 3), uploads (Phase 4), caching (Phase 5), theming (Phase 6), or any public UI.

## Goal of this phase
Add login for exactly **one admin** (the site owner) with Auth.js v5 and GitHub/Google OAuth. Only the email in `ADMIN_EMAIL` may sign in; every other account is rejected and no database row is created for it. Protect everything under `/admin` (except `/admin/login`) and provide reusable server-side guards that Phase 3's server actions and Phase 4's upload routes will call.

## Current state of the repo (verified)
- Next.js **16.5.0**, React 19.3, TypeScript strict, Tailwind 4. `next.config.ts` has `cacheComponents: true`, which matters for auth (see Step 7).
- App Router lives in `src/app/`. The path alias is `@/*` → `./src/*`.
- Phase 1 is done (but **not yet committed**):
  - `src/db/index.ts` exports `db` (Drizzle + `drizzle-orm/neon-http`, `casing: "snake_case"`), with `import "server-only"`.
  - `src/db/schema.ts` defines the 8 content tables and their enums, and exports types.
  - `src/lib/env.ts` validates env vars with zod (currently only `DATABASE_URL`), with `import "server-only"`.
  - `drizzle.config.ts` loads env via `loadEnvConfig` from `@next/env`, with `casing: "snake_case"`. The migrations are in `drizzle/`.
  - `scripts/seed.ts` creates its own DB client and imports only `schema.ts`.
- shadcn/ui is set up (`components.json`, style `base-nova`, built on `@base-ui/react`). There is a `src/components/ui/button.tsx`. `src/lib/utils.ts` re-exports `cn` from the `cn` package (shadcn's official class-merge package, so this is intended and should not be replaced).
- **Package manager is pnpm 11** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`). `package-lock.json` has been deleted. **Use `pnpm` for every install and script** (`pnpm add`, `pnpm run build`, `pnpm dlx`). Never use `npm install` or `npx`, because that would recreate `package-lock.json`.
  - `pnpm-workspace.yaml` sets a minimum release age. If `pnpm add` refuses a package because it's too new, **stop and tell the user** which package and version were blocked. Don't edit `pnpm-workspace.yaml` or add exclusions yourself.
- Dependencies are installed and working (`next@16.5.0`, `cn` present). The Neon database is connected (`DATABASE_URL` in `.env.local`), and Phase 1 migrations + seed have been applied.

## Step 0: Commit Phase 1 and read the docs (required)
1. Phase 1 is **not committed yet**. Run `git status` first and confirm `.env.local` is **not** listed. Check that `package-lock.json` shows as deleted and `pnpm-lock.yaml` / `pnpm-workspace.yaml` as new (expected). Then `git add -A && git commit -m "feat: phase 1 database foundation (pnpm, drizzle, neon)"`.
2. Sanity check before changing anything: `pnpm run typecheck` and `pnpm run build` must pass on the current code. If they don't, fix the root cause first and report what you fixed.
3. `AGENTS.md` warns that this Next.js version differs from your training data. Read these local docs and follow them over your memory. They're under `node_modules/next/dist/docs/` (pnpm symlinks `node_modules/next`, so if a path doesn't resolve, use `Glob` with `**/next/dist/docs/**/<name>.md`).
   - `app/guides/authentication-with-cache-components.md` (**the most important one**: exact patterns for reading the session with `cacheComponents: true`)
   - `app/guides/authentication.md` (Data Access Layer pattern)
   - `app/guides/data-security.md`
   - `app/api-reference/config/next-config-js/cacheComponents.md`
   - `app/api-reference/file-conventions/proxy.md` (`proxy.ts` replaces `middleware.ts` in Next 16; we won't use it, but understand why)
   - `app/api-reference/functions/unauthorized.md` and `app/api-reference/config/next-config-js/authInterrupts.md` (read them, but **don't** enable `authInterrupts`; we use `redirect` + a thrown error instead)
   - `cookies`, `redirect`, and `searchParams` / `params` (both are **Promises**, so `await` them)
4. After installing, read the Drizzle adapter README/types in `node_modules/@auth/drizzle-adapter` for the exact Postgres table definitions it expects.

## Step 1: Install
```
pnpm add next-auth@beta @auth/drizzle-adapter
```
`next-auth@5.0.0-beta.x` declares peer support for Next 16 and React 19. Do not install `@auth/core` separately unless the adapter's docs require it. If pnpm prints peer-dependency warnings, report them; don't silence them.

## Step 2: Environment variables
1. Generate a secret with `pnpm dlx auth secret` (or `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`). Put it in `.env.local` as `AUTH_SECRET` **without printing the value** in your output. **Append** to `.env.local`; never overwrite it, because it already holds `DATABASE_URL`.
2. Add to `.env.example` (with placeholder values and a comment for each):
   ```
   # Auth.js
   AUTH_SECRET=""                 # pnpm dlx auth secret
   ADMIN_EMAIL="you@example.com"  # the ONLY email allowed to sign in
   # GitHub OAuth app: https://github.com/settings/developers
   #   Homepage URL: http://localhost:3000
   #   Callback URL: http://localhost:3000/api/auth/callback/github
   AUTH_GITHUB_ID=""
   AUTH_GITHUB_SECRET=""
   # Google OAuth client (optional): https://console.cloud.google.com/apis/credentials
   #   Authorized redirect URI: http://localhost:3000/api/auth/callback/google
   AUTH_GOOGLE_ID=""
   AUTH_GOOGLE_SECRET=""
   ```
3. Extend `src/lib/env.ts` (keep the existing pattern and error style):
   - `AUTH_SECRET`: required, min length 32
   - `ADMIN_EMAIL`: required, `z.email()`, transformed with `.trim().toLowerCase()`
   - `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` and `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`: optional, but **each pair is all-or-nothing**, and **at least one full pair must exist** (use `superRefine`). The error names the variables, never the values.
   - Export helpers `env.hasGithub` and `env.hasGoogle` (booleans).
4. If `.env.local` lacks `ADMIN_EMAIL` or both OAuth pairs, **stop and ask the user** to create the OAuth app(s) using the URLs above and fill in `.env.local`. Never invent credentials.

## Step 3: Auth tables (`src/db/schema.ts`)
Append the four Auth.js tables at the end of the schema file, under a clear `// ---- Auth.js ----` section:
- `users` (table name `user`), `accounts` (`account`), `sessions` (`session`), `verificationTokens` (`verification_token`)
- Copy the **exact column set, types, and composite primary keys** from the installed `@auth/drizzle-adapter` Postgres docs. The adapter reads columns by their **TS property names** (`emailVerified`, `userId`, `providerAccountId`, `sessionToken`, etc.), so keep those keys exactly. The project's `casing: "snake_case"` will map them to snake_case DB columns, which is fine because the adapter uses the table objects, not raw SQL.
- `user.id`: `text` primary key with `.$defaultFn(() => crypto.randomUUID())`, as in the adapter docs
- Foreign keys `account.userId` and `session.userId` → `user.id` with `onDelete: "cascade"`
- Export the types `User` and `Session` (avoid name clashes with Auth.js imports by aliasing where needed, e.g. `DbUser`).
- Do not change any Phase 1 table.

Then run `pnpm run db:generate` (check the SQL: it should only **add** the 4 tables + FKs) and `pnpm run db:migrate`.

## Step 4: Auth config (`src/auth.ts`)
Create `src/auth.ts` exporting `{ handlers, auth, signIn, signOut }` from `NextAuth({...})`:
- `adapter: DrizzleAdapter(db, { usersTable: users, accountsTable: accounts, sessionsTable: sessions, verificationTokensTable: verificationTokens })`
- `session: { strategy: "database", maxAge: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 }`. Database sessions let us revoke access by deleting rows.
- `providers`: add `GitHub` only if `env.hasGithub`, and `Google` only if `env.hasGoogle`. Pass the env values explicitly. Set `allowDangerousEmailAccountLinking: true` on both. This is safe here because sign-in is restricted to one verified admin email, and it lets the owner use either provider without an `OAuthAccountNotLinked` error. Add a code comment explaining this.
- `pages: { signIn: "/admin/login", error: "/admin/login" }`
- `callbacks.signIn({ user, account, profile })`:
  - Normalize the email (`trim().toLowerCase()`) and compare it to `env.ADMIN_EMAIL`. Return `false` on mismatch or missing email.
  - For Google, also require `profile?.email_verified === true`.
  - This callback runs **before** the adapter creates the user, so a rejected user never gets a DB row. You'll verify this in testing.
- `callbacks.session({ session, user })`: expose only `session.user.id`, `email`, `name`, `image`. Add a `next-auth.d.ts` module augmentation in `src/types/next-auth.d.ts` so `session.user.id: string` is typed.
- `trustHost: true` only if the docs require it for local or Vercel use. Check the docs before adding it.
- Add `import "server-only"` at the top.

### Route handler
`src/app/api/auth/[...nextauth]/route.ts`: `import { handlers } from "@/auth"; export const { GET, POST } = handlers;`

## Step 5: Server guards (`src/server/auth/guards.ts`)
`import "server-only"`. Wrap with React `cache()` so repeated calls in one request hit the DB once:
- `getAdminSession()` returns `Session | null`. It calls `auth()` and returns the session **only if** `session.user.email` (lower-cased) equals `env.ADMIN_EMAIL`. Never trust the session alone; re-check the email (defense in depth).
- `requireAdminPage()`: for Server Components and layouts. If there's no admin session, `redirect("/admin/login")`. Returns the session.
- `requireAdmin()`: for Server Actions and route handlers in later phases. If there's no admin session, `throw new UnauthorizedError()` (a custom error class exported from the same file). Returns the session.
- Add a JSDoc comment on each guard saying when to use it. Phase 3 server actions and Phase 4 UploadThing middleware **must** call `requireAdmin()`.

Do **not** rely on `proxy.ts` for security. Per the Next docs, proxy is only for optimistic checks. Do not create `proxy.ts` or `middleware.ts` in this phase; the layout and per-action guards are the real protection.

## Step 6: Routes and UI
Use the existing shadcn `Button` (`@/components/ui/button`) and Tailwind. Keep the UI minimal, neutral, and monochrome; Phase 6 owns theming. Add more shadcn components only through `pnpm dlx shadcn@latest add <name>` if you truly need them (e.g. `card`).

```
src/app/admin/
  login/page.tsx              # public
  (protected)/layout.tsx      # guarded
  (protected)/page.tsx        # placeholder dashboard at /admin
```
1. **`/admin/login`**
   - If an admin session already exists, `redirect("/admin")`.
   - Show one button per **enabled** provider ("Continue with GitHub" / "Continue with Google"). Each is a `<form action={...}>` with an inline server action calling `signIn("github", { redirectTo: "/admin" })`.
   - Read `searchParams` (a Promise, so await it). If `error === "AccessDenied"`, show "This account is not authorized." For any other error, show "Sign-in failed. Please try again." Never echo the raw query value.
   - Set metadata `robots: { index: false, follow: false }`.
2. **`(protected)/layout.tsx`**
   - Calls `requireAdminPage()`.
   - Shows a small top bar: site name, the admin's email/avatar, and a "Sign out" form button (server action → `signOut({ redirectTo: "/admin/login" })`).
   - Set the same `robots` noindex metadata.
3. **`(protected)/page.tsx`**
   - "Welcome back, {name}" plus a short note: "Content management arrives in Phase 3."

## Step 7: Cache Components compatibility (important)
With `cacheComponents: true`, anything that reads request data (`auth()` reads cookies) is dynamic and **must** render inside a `<Suspense>` boundary, or `next build` fails with an "uncached data accessed outside of `<Suspense>`" style error.
- In the protected layout and the login page, move the session-reading part into an async child component wrapped in `<Suspense fallback={...}>` with a minimal skeleton. Follow the exact pattern from the local `cacheComponents` docs.
- Do **not** add `"use cache"` to anything that reads the session.
- Do not disable `cacheComponents`.

## Step 8: Security checklist (implement all of it)
- Sign-in is restricted in `callbacks.signIn`, **and** the email is re-checked in `getAdminSession()`.
- No auth logic lives only on the client. No client component imports `@/auth` or `src/server/*`.
- Error messages never reveal whether an email exists or what `ADMIN_EMAIL` is.
- Secrets are never logged. Don't add `debug: true` permanently.
- Auth.js session cookies stay at their secure defaults (don't override cookie options).
- Server actions get CSRF protection by default in Next. Don't add custom GET-based sign-out links; sign out only through the POST form.

## Constraints & conventions
- TypeScript strict, no `any`, named exports (default exports only where Next requires them).
- Don't modify `next.config.ts`, `AGENTS.md`, `eslint.config.mjs`, Phase 1 tables, or `scripts/seed.ts` (the seed must still pass untouched, because it doesn't touch the auth tables).
- Don't add packages beyond `next-auth@beta` and `@auth/drizzle-adapter` (plus shadcn components if needed) without stating why.
- If something fails, find the root cause and fix it. Don't weaken checks, skip steps, or bypass type errors with casts.

## Expected new or changed files
```
.env.example                              (updated)
src/lib/env.ts                            (updated)
src/db/schema.ts                          (auth tables appended)
drizzle/0001_*.sql + meta                 (generated)
src/auth.ts
src/types/next-auth.d.ts
src/server/auth/guards.ts
src/app/api/auth/[...nextauth]/route.ts
src/app/admin/login/page.tsx
src/app/admin/(protected)/layout.tsx
src/app/admin/(protected)/page.tsx
package.json / pnpm-lock.yaml            (deps)
```

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, and `pnpm run build`: all pass with 0 errors.
2. `pnpm run db:generate` after migrating reports no pending changes. `pnpm run db:seed` still works.
3. `pnpm run dev`, then go to `/admin` while logged out → redirected to `/admin/login`.
4. Log in with the **admin** GitHub/Google account → land on `/admin` and see "Welcome back". One row each exists in `user`, `account`, and `session`.
5. Log in with a **different** account (ask the user to try one if you can't) → back on `/admin/login` with "This account is not authorized", and **no new row** in `user` or `account`. Check with a Drizzle query or `pnpm run db:studio`.
6. Sign out → the session row is deleted, and `/admin` redirects to login again.
7. Write a tiny temporary check (e.g. a throwaway server action or script) that calls `requireAdmin()` without a session and confirms it throws `UnauthorizedError`. Then **delete the temporary code**.
8. `git status` shows no `.env.local`. Commit with `feat: phase 2 single-admin authentication`.

Steps 4–6 need a real browser OAuth flow. If you can't complete them yourself, give the user clear click-by-click steps to run and the DB checks to confirm, and say plainly which items you verified and which the user still needs to verify.

Finish with a short summary: files changed, commands run with their results, manual steps for the user (OAuth app setup, env values), and anything left unverified. Do not start Phase 3.
