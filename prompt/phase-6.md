# Phase 6 Prompt: Time-Based Theme System

> Run with `/phase start 6` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 6 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 6: no `/classic` page or SEO (Phase 7), no 3D scene or Zustand (Phase 8+).

## Goal of this phase
Build the **theme system** the whole public site and the 3D scene will share:
1. The site's look follows the **visitor's device local time**: dawn / morning / afternoon / evening / night, each with its own palette and accent.
2. **No flash**: the correct theme is on `<html>` before first paint, even though pages are cached and static (so the server cannot know the visitor's time).
3. A **manual switcher** (Auto / Light / Dark / any phase), persisted in `localStorage`, that overrides the clock.
4. **Smooth** color transitions, and the phase is **re-checked every few minutes**.
5. A plain-data **scene config per phase** (sky, sun, fog, light) exported for Phase 8, with no `three` dependency.
6. A greeting that shows the visitor's timezone, e.g. "Good evening from Asia/Kolkata".

## Current state (verified)
- Next.js **16.5.0**, `cacheComponents: true`. `src/app/layout.tsx` is a plain server layout (Geist fonts, `<html lang="en" className="... h-full antialiased">`, `<body className="min-h-full flex flex-col">`). Pages (`/`) are cached/prerendered, so **no server code may read the visitor's time, cookies, or headers to pick a theme**.
- `src/app/globals.css`: Tailwind 4 + shadcn tokens (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`, …) on `:root` and `.dark`, with `@custom-variant dark (&:is(.dark *))`. All shadcn components and the admin UI use these tokens.
- `next-themes` (^0.4.6) is installed and used **only** by `src/components/ui/sonner.tsx` (`useTheme`). There is **no ThemeProvider mounted**, so the toaster currently always sees `"system"`.
- `src/theme/`, `src/store/`, `src/three/` exist but are empty. `zustand` is **not** installed (Phase 8).
- `src/app/page.tsx` is the Phase 5 temporary landing (avatar, name, headline, socials, "Portfolio tour coming soon", footer with `UpdatedAt`). `src/components/public/` has `social-links.tsx`, `updated-at.tsx`. `UpdatedAt` shows the pattern for client-only locale formatting using `useSyncExternalStore`.
- Owner standing requirement: **every new screen must look modern and polished**, including the switcher UI.

---

## Step 0: Prerequisites (required)
1. Read `.claude/memory/index.md` and `working.md`. If **Phase 5 is not committed**, stop and ask the owner to confirm Phase 5's pending checks and commit (`feat: phase 5 cached public data layer`), then run `/consolidate end-of-phase 5`. Don't mix Phase 5 and 6 changes in one commit.
2. Read the local docs and follow them over your memory (`node_modules/next/dist/docs/app/`, or ask the `next-docs-expert` agent):
   - How `<script>` and inline scripts work in the root layout (`next/script` strategies vs a plain `<script>`; hydration and `suppressHydrationWarning` guidance).
   - Anything about `cacheComponents` and root layouts (what is allowed in a static shell, and what must sit inside `<Suspense>`).
   - `getting-started/fonts.md` only if you touch fonts (you shouldn't need to).
3. Read `node_modules/next-themes/README.md` (or its types) so you can make an **informed, recorded decision** in Step 1.

## Step 1: Decide the architecture (then record it with `/remember`)
Two valid options. **Default to Option B** unless the docs or a test proves it can't work:
- **Option A: `next-themes`** for light/dark/custom values plus a separate hand-written phase attribute. Two systems to keep in sync.
- **Option B (recommended): a small first-party theme module** in `src/theme/`: one external store + one inline script + one provider, built on `useSyncExternalStore`. It handles the "which phase is it" logic, which `next-themes` can't compute.

If you choose B, `next-themes` must not be left half-used: either keep it **only** if something still needs it, or point `src/components/ui/sonner.tsx` at the new store and remove the dependency with `pnpm remove next-themes`. Ask the owner before removing a dependency. Whatever you choose, the Toaster must show the correct light/dark style.

## Step 2: The model (`src/theme/`)
Create these files. Keep the pure logic free of React, DOM, and Next imports so it is unit-testable.

### `src/theme/phases.ts`: pure logic and data (no React)
- `export const PHASES = ["dawn","morning","afternoon","evening","night"] as const; export type Phase = (typeof PHASES)[number];`
- `getTimePhase(date: Date = new Date()): Phase` using the **local hour** (`date.getHours()`):
  | Phase | Local hours |
  |---|---|
  | dawn | 05:00–07:59 |
  | morning | 08:00–11:59 |
  | afternoon | 12:00–16:59 |
  | evening | 17:00–20:59 |
  | night | 21:00–04:59 |
  Define the boundaries as one exported constant table so the inline script (below) and this function can't drift apart.
- `type Mode = "light" | "dark"`; each phase maps to a **base mode**: dawn/morning/afternoon → `light`, evening/night → `dark`. Export `PHASE_MODE`.
- `type ThemePreference = "auto" | "light" | "dark" | Phase`.
- `resolveTheme(pref: ThemePreference, now: Date): { phase: Phase; mode: Mode }` with these **exact semantics** (document them in a comment):
  - `auto`: `phase = getTimePhase(now)`, `mode = PHASE_MODE[phase]`.
  - `light` / `dark`: **mode is forced**; `phase` still follows the clock (so the accent stays time-aware).
  - a specific phase: **pins both** phase and its mode.
- `isThemePreference(value: unknown): value is ThemePreference` for validating `localStorage` content (anything invalid → `"auto"`).
- `PHASE_LABELS` (human names + a lucide icon *name* string, not a component, so the file stays React-free), and `greetingFor(phase)` → "Good morning" / "Good afternoon" / "Good evening"; use "Good night" for **night** only if it reads naturally, otherwise "Hello" (pick one and be consistent). Dawn → "Good morning".

### `src/theme/scene.ts`: 3D export (plain data, no `three` import)
`export type SceneConfig` and `export const SCENE_CONFIG: Record<Phase, SceneConfig>` and `getSceneConfig(phase)`. Colors are **hex strings** (Three-compatible), numbers are plain. Fields:
`skyTop`, `skyBottom`, `fogColor`, `fogNear`, `fogFar`, `sunColor`, `sunIntensity`, `sunElevationDeg` (0–90) and `sunAzimuthDeg` (0–360), `ambientColor`, `ambientIntensity`, `groundColor`, `exposure`, `starsOpacity` (0 by day, up at night), `bloomIntensity` (0 for day phases, a small value at night; Phase 11 uses it).
Make the five presets visibly distinct and believable (dawn = low warm sun + pink/peach sky; morning = bright cool; afternoon = high sun, neutral and clear; evening = low orange sun, purple/indigo sky; night = moon-blue light, dark sky, stars). Add a short comment that Phase 8 consumes this and Phase 11 consumes `bloomIntensity`.

### `src/theme/store.ts`: the client store (`"use client"`-safe, no JSX)
A tiny external store (no zustand):
- State: `{ preference: ThemePreference; phase: Phase; mode: Mode }`.
- Storage key constant `THEME_STORAGE_KEY = "portfolio-theme"`; **every** `localStorage` read/write is in `try/catch` (private mode, blocked storage). If storage fails, still work in memory.
- `subscribe`, `getSnapshot` (stable object identity between changes, required by `useSyncExternalStore`), `getServerSnapshot` (returns a constant `{ preference: "auto", phase: "afternoon", mode: "light" }`; used only for the SSR/hydration pass).
- `setPreference(pref)`: validate, persist, recompute, write `<html>` attributes (via the shared `applyTheme`), notify.
- `refresh()`: recompute from the clock (only changes anything for `auto`, or a forced light/dark whose phase should still follow the clock), apply, notify only if the result changed.
- `applyTheme(phase, mode)`: sets `document.documentElement.dataset.phase`, toggles the `dark` class (so the **existing shadcn `.dark` variant keeps working**), and sets `style.colorScheme`.
- Cross-tab sync via the `storage` event.

### `src/theme/no-flash-script.ts`: the inline script source
Export a **string** containing a self-contained IIFE (no imports, ES5-safe, wrapped in `try/catch`) that, before paint:
1. reads `localStorage["portfolio-theme"]` (invalid/missing → `"auto"`),
2. computes phase + mode with the **same boundary table** (generate the script string from the shared constants in `phases.ts`, e.g. by `JSON.stringify`-ing the table into the template, so there is a single source of truth),
3. sets `data-phase`, toggles the `dark` class, sets `color-scheme`,
4. on any error, falls back to `data-phase="afternoon"` with no `dark` class.
Keep it under ~1 KB minified in spirit (readable is fine; it just must be small).

### `src/theme/theme-provider.tsx` (`"use client"`)
- Mounts once. Subscribes via `useSyncExternalStore`. Exposes a `useTheme()` hook returning `{ preference, phase, mode, setPreference }`. **Name collision note:** if `next-themes` stays installed, name this hook `usePortfolioTheme` to avoid confusion.
- On mount: call `refresh()`, then **re-check every 5 minutes** (`setInterval`), and also on `visibilitychange` (tab becomes visible) and `focus`, then clean up on unmount.
- Does **not** render anything that depends on the clock during SSR (see hydration rules).

## Step 3: Wire it into the root layout (`src/app/layout.tsx`)
- Add `suppressHydrationWarning` to `<html>` (the inline script mutates its attributes before React hydrates; this is the documented, expected usage).
- Put the no-flash script **in `<head>`** (or as the first child of `<body>` if the docs say head scripts need `next/script`) as a **plain inline `<script>`** that runs synchronously before paint. Do **not** use `next/script` with `afterInteractive`/`lazyOnload`, which would cause a flash. Follow what the local docs say works with the React 19 + `cacheComponents` root layout. Verify by testing it: the first paint must already have the correct theme.
- Mount `<ThemeProvider>` around `{children}`. Keep the layout a **server component**; keep `metadata` as is. Don't read cookies, headers, or time on the server.
- The static HTML default (when JS is blocked or the script fails) is `afternoon` / light: set `data-phase="afternoon"` on `<html>` in the server markup so no-JS visitors get a clean, valid look.

## Step 4: Design tokens per phase (`src/app/globals.css`)
Keep the **minimal black/white base**, plus **one accent per phase**. Add tokens without breaking the shadcn tokens:
- Keep the `:root` (light) and `.dark` blocks as the neutral base. Add `--phase-accent`, `--phase-accent-foreground`, `--phase-accent-soft` (a low-contrast tint for backgrounds), and `--phase-glow` (for soft shadows/gradients), defined **per phase** with `:root[data-phase="dawn"] { … }` etc. Register them in `@theme inline` as `--color-phase-accent`, `--color-phase-accent-foreground`, `--color-phase-accent-soft` so utilities like `bg-phase-accent`, `text-phase-accent` work.
- Make `--ring` and `--primary` **not** change (admin readability is a priority). The accent is used for highlights only: links on hover, badges, focus-visible glow, subtle gradient backdrops.
- Light phases may slightly warm/cool the base background (very subtle tint, e.g. a 1–3% chroma shift in OKLCH) but keep **WCAG AA** contrast for body text against the background (≥ 4.5:1) in all five phases. Check the accent-on-background and accent-foreground-on-accent pairs too. Compute contrast and report the numbers in a table (a quick script run in the scratchpad dir is fine; don't commit it).
- **Smooth transitions:** apply `transition: background-color .6s ease, color .6s ease, border-color .6s ease` on `html, body` and the main surfaces, **but not on first paint** (that would animate from the default theme to the correct one). Implement it with an `html.theme-ready` class that the provider adds on the first animation frame after mount, and put the transition rules under `html.theme-ready`. Wrap in `@media (prefers-reduced-motion: no-preference)`; reduced-motion users get instant switches.
- **Admin stays calm:** the admin area follows **light/dark only** and ignores the phase accent. Scope with a wrapper attribute (e.g. `data-scope="admin"` on the admin root layout) so phase-specific accents and tints don't apply under it. Do not restyle the admin forms.

## Step 5: The theme switcher UI (`src/components/theme/`)
- `theme-switcher.tsx` (`"use client"`): a polished control that offers **Auto, Light, Dark, Dawn, Morning, Afternoon, Evening, Night**. Use the existing shadcn `dropdown-menu` (base-ui) **or** a compact segmented control + phase popover; pick whichever is more accessible and elegant, and keep it keyboard-operable (arrow keys, Esc, visible focus, `aria-label`, current choice announced).
  - Trigger shows the **current effective** phase icon (lucide: `Sunrise`, `Sun`, `SunMedium`/`CloudSun`, `Sunset`, `Moon`) and, for Auto, a subtle "Auto" indicator. Labels must be real text, not icon-only.
  - **Hydration-safe:** the trigger renders a stable placeholder of the same size on the server and first client render, then the real state after mount (use `useSyncExternalStore` with the server snapshot, or a mounted flag). No layout shift, no hydration warning.
- Position: a small fixed top-right control on the public home page (leave room for Phase 7/10 to reuse it). Not shown on `/admin/*`.
- `greeting.tsx` (`"use client"`): "**Good evening** from **Asia/Kolkata**" using `Intl.DateTimeFormat().resolvedOptions().timeZone` (fallback: omit "from …" if unavailable). Client-only value, so it must use the same hydration-safe pattern (render a same-height skeleton/placeholder on the server). Also show the local time ("19:42") if it looks good, updating on the 5-minute re-check, not every second.

## Step 6: Use it on the home page (`src/app/page.tsx`)
Minimal edits only: add the `<ThemeSwitcher />` and `<Greeting />` and let the phase accent show up tastefully (e.g. a soft radial glow behind the avatar using `--phase-glow`, the "Available for work" badge dot using `--phase-accent`, link hover color). Keep it monochrome-first, accent-second. **Do not** restructure the Phase 5 data flow, and don't add nav or sections (that is Phase 7).
- The page itself stays **cached/static**: no `cookies()`/`headers()`/time reads on the server. Verify the build output symbol for `/` is unchanged from Phase 5.
- Update the Toaster so toasts match light/dark (Step 1).

## Step 7: Document and record
- Add `src/theme/README.md` (short): the model (preference vs phase vs mode), how to add a phase, how Phase 8 should read `SCENE_CONFIG` and subscribe to the store (outside React via `store.subscribe` for the render loop; inside React via the hook), and the no-flash script contract.
- `/remember` (imp ≥ 4): the architecture decision (Option A/B and why), the semantics of Light/Dark vs phase pins, the admin-ignores-accent rule, and any gotcha you hit with inline scripts or hydration under `cacheComponents`.

## Constraints
- pnpm only. **No new dependencies** (`next-themes` removal needs owner approval). No `three`, `zustand`, or `gsap`.
- **No migrations.** Don't touch the schema, auth, uploads, public data layer (`src/db/*`), or admin forms.
- Never read the clock on the server to decide a theme. Don't put `"use cache"` anywhere in this phase.
- Client components never import `@/auth`, `@/db`, or `src/server/*`.
- TypeScript strict, no `any`. Named exports (default only where Next requires it). Tailwind tokens/CSS variables only, no hard-coded hex in components (hex is allowed in `scene.ts`).
- Every `localStorage` access is wrapped in `try/catch`.
- Don't build Phase 7 pages or the 3D scene. Don't start Phase 7.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. `/` keeps the same static/partial-prerender symbol as in Phase 5.
2. **Boundary tests:** a throwaway script (scratchpad, not committed) or inline assertions prove `getTimePhase` for every hour 0–23 matches the table, and `resolveTheme` semantics for `auto`, `light`, `dark`, and a pinned phase. Show the output. Also confirm the inline script's computed phase equals `getTimePhase` for all 24 hours (same boundary source).
3. **No flash:** with the production server running, load `/` and confirm `<html>` has `data-phase` set **before hydration**. Verify via view-source (static default present) plus a throttled-CPU or "disable JavaScript after load" check, or by reasoning from the script placement, and state which you did. Say plainly what needs the owner's browser.
4. **Hydration:** no hydration warnings in the dev console for `/` (switcher, greeting, `<html>` attrs).
5. **Switcher:** choosing each of the 8 options changes the theme live; the choice survives reload; "Auto" returns to the clock; works across two tabs (`storage` event); with `localStorage` blocked, the site still renders and the switcher still works in memory.
6. **Clock re-check:** with the OS clock or a temporary override of the interval/time source (revert after), the phase flips without a reload. Say how you tested it.
7. **Transitions:** switching animates smoothly; first load does **not** animate; with `prefers-reduced-motion: reduce` it switches instantly.
8. **Contrast:** the table of AA numbers for all five phases (body text, muted text, accent on background, accent-foreground on accent): all ≥ 4.5:1 (3:1 only for large text/UI components, and say which).
9. **Admin unaffected:** `/admin` and its forms look the same as before in light and dark, with no phase accents, and toasts match the current mode.
10. `grep -rn "three\|zustand\|gsap" package.json src/theme` shows nothing. `SCENE_CONFIG` has all 5 phases, with every field defined (add a type-level exhaustiveness check).
11. `pnpm run db:generate` reports no changes. No client component imports `@/db/*`.

Items 3–7 and 9 need a browser. Run what you can (curl for the static HTML, scripts for the logic). For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 6`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 6 time-based theme system` (never `.env.local`). Don't start Phase 7.
