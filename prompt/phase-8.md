# Phase 8 Prompt: 3D Scene Foundation

> Run with `/phase start 8` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 8 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 8: no robot model or animation (Phase 9), no speech bubbles, content panels, welcome flow, or deep links (Phase 10), no performance tuning or fallbacks beyond the basics listed here (Phase 11).

## Goal of this phase
Build the **3D foundation** the robot guide will live in:
1. A client-only, lazy-loaded `<TourCanvas>` (React Three Fiber) with a polished **loading screen** showing real progress %.
2. A minimal environment: floor, fog, soft shadows, a sky, and stars at night, all **driven by the Phase 6 time-phase** (`SCENE_CONFIG`) and re-lighting smoothly when the phase changes.
3. **Six stations** in an arc: About, Experience, Education, Projects, Skills, Contact. Each is a placeholder (a pedestal plus a label), not final content.
4. A **camera rig** with smooth GSAP moves between stations (and an overview/home pose).
5. A **Zustand store** for tour state (current station, guide state, scene readiness).
6. Mounted on `/` (the tour entry), with the existing landing kept as the loading/fallback surface and `/classic` always one click away.

## Current state (verified)
- Next.js **16.5.0**, `cacheComponents: true`, React **19.3.1**. `three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `zustand` are **not installed**. `src/three/` and `src/store/` exist but are **empty**.
- **Phase 6 theme** (`src/theme/`): `phases.ts` (`Phase`, `getTimePhase`, `resolveTheme`), `scene.ts` (`SCENE_CONFIG: Record<Phase, SceneConfig>` and `getSceneConfig(phase)`; plain data with hex colors for `skyTop`, `skyBottom`, `fogColor`, `fogNear`, `fogFar`, `sunColor`, `sunIntensity`, `sunElevationDeg`, `sunAzimuthDeg`, `ambientColor`, `ambientIntensity`, `groundColor`, `exposure`, `starsOpacity`, `bloomIntensity`), `store.ts` (an external store: `subscribe`, `getSnapshot` returning `{preference, phase, mode}`, `setPreference`, `refresh`), and `theme-provider.tsx` exposing `usePortfolioTheme()`. `src/theme/README.md` documents how Phase 8 should consume it: **outside React (the render loop) use `subscribe` + `getSnapshot`, inside React use the hook.** `bloomIntensity` is for Phase 11, so ignore it here.
- **Phase 5/7 data:** `getPublicPortfolio()` (cached, DTO-only) returns `PublicPortfolio` including `guide: PublicGuideScript[]` (`station`, `title`, `lines`) and the profile. Station ids come from the DB enum: `about | experience | education | projects | skills | contact` (`stationEnum`, type `Station` in `src/db/schema.ts`). **Client components must never import `@/db/*`.** The `Station` **type** may be re-declared as a string-literal union in `src/three` (don't import the schema file into client code).
- `src/app/page.tsx` is a polished landing (greeting, avatar, headline, socials, `ThemeSwitcher`, link to `/classic`). `src/components/public/` has `site-header`, `public-shell`, etc. for the classic pages. `src/components/theme/` has `ThemeSwitcher` and `Greeting`.
- `src/app/classic` and `src/app/projects/[slug]` exist (Phase 7). They are the SEO and accessibility path. Don't change them.
- Owner standing requirement: **every new screen must look modern and polished**, including the loading screen and HUD.

---

## Step 0: Prerequisites (required)
1. Read `.claude/memory/index.md` and `working.md`. If **Phase 7's browser checks** are still pending in working memory, ask the owner to confirm them first. Also confirm Phase 7 is committed.
2. Read these local docs and follow them over your memory (`node_modules/next/dist/docs/app/`, or ask the `next-docs-expert` agent):
   - `guides/lazy-loading.md` (`next/dynamic`, `ssr: false` is **only allowed in Client Components** in the App Router, and how Suspense and `loading` interact).
   - `getting-started/server-and-client-components.md`: where the client boundary sits, and passing serializable props from server to client.
   - Anything on `cacheComponents` + Suspense for a page that renders a client-only component.
   - `config/next-config-js/transpilePackages.md` (only if a package turns out to need it).
3. **Ask the owner before installing** (CLAUDE.md: if pnpm's minimum-release-age policy blocks a package, stop and ask). Planned dependencies: `three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `zustand`, and dev `@types/three`. Use `pnpm add`. Pick versions compatible with **React 19.3** (R3F v9 line, drei matching). Verify peer dependencies, and report the installed versions.
4. Check WebGL availability in the dev environment (Chrome with hardware acceleration). You can't see the canvas in a headless run, so plan verification accordingly (see the Definition of done).

## Step 1: Architecture decisions (record each with `/remember`, imp ≥ 4)
Decide and record:
- **Where the canvas mounts:** `/` hosts the tour (server component fetches `getPublicPortfolio()`, passes a **small serializable subset** to a client `TourExperience`). No admin or DB code on the client.
- **What the client receives:** only what the 3D side needs now: `fullName`, `headline`, `guide` (station titles and lines), and station availability flags (which sections have data). Don't ship the whole portfolio into the client bundle until a phase needs it (Phase 10 panels will extend it deliberately).
- **Landing fallback:** the current landing markup moves into a reusable server component (`src/components/public/landing.tsx`) that is shown (a) as the Suspense fallback/loading surface, (b) when JS is off (`<noscript>`), and (c) while `dynamic(..., { ssr: false })` hasn't loaded. The result: a visitor never sees a blank page, and the page keeps real SEO text. Keep the `h1` and the `/classic` link in the server HTML.

## Step 2: Tour state (`src/store/tour-store.ts`)
A Zustand store (`create`), client-only. No server imports.
- `type StationId = "about" | "experience" | "education" | "projects" | "skills" | "contact"`; export `STATION_ORDER: readonly StationId[]` in that order.
- State: `currentStation: StationId | null` (null = overview/home), `status: "loading" | "ready" | "touring"`, `guideState: "idle" | "greeting" | "walking" | "talking"` (a **typed placeholder** only; Phase 9 owns the state machine, so don't implement behavior), `isTransitioning: boolean`.
- Actions: `setReady()`, `goToStation(id)`, `goToOverview()`, `next()`, `prev()` (clamped or wrapping, so pick one and document), `setTransitioning(boolean)`.
- Export **selectors** and use them (no whole-store subscriptions in components, to avoid rerenders). The store must be usable **outside React** (`useTourStore.getState()` / `.subscribe`) because the render loop and GSAP callbacks need it.
- Pure helpers (`next`/`prev` index math) live in a separate pure function so they can be tested without React.

## Step 3: Stations layout (`src/three/stations.ts`, no `three` import)
Pure data so Phase 9 (robot walking) and Phase 10 (panels) can reuse it:
- `STATIONS: Record<StationId, { id; label; position: [x,y,z]; lookAt: [x,y,z]; cameraOffset: [x,y,z]; accentIndex }>`.
- Arrange the 6 stations on a **semicircular arc** (radius ≈ 9, spanning ≈ 160°), centered on a **home/spawn point** near the origin where the robot will later start. All stations face the center. The visitor-facing side is the open side of the arc (+z toward the camera). The order About → Contact runs left to right.
- `HOME_CAMERA: { position, lookAt }` showing the whole arc (overview), and per-station camera poses derived from `position` and `cameraOffset` (a 3/4 view slightly above eye level, leaving **room on one side** for Phase 10's panel and Phase 9's robot).
- Export a pure function `getStationCameraPose(id)`.

## Step 4: Scene (`src/three/`)
Build with R3F + drei. Keep components small, typed (no `any`), and in separate files:
- `tour-canvas.tsx` (`"use client"`): the `<Canvas>`. Settings: `shadows="soft"` (or `PCFSoftShadowMap` per the installed version's API), `dpr={[1, 2]}`, `camera` initial pose from `HOME_CAMERA`, `gl={{ antialias: true, powerPreference: "high-performance" }}`, tone mapping on, `frameloop="always"` for now (Phase 11 tunes it). Canvas fills a `fixed inset-0` container; the page behind it must not scroll.
- `scene.tsx`: composes the pieces below inside `<Suspense>`.
- `environment/sky.tsx`: a gradient sky dome (big sphere with a vertical `skyTop`→`skyBottom` gradient shader or vertex colors; **no HDRI download**, so the foundation has no heavy network asset) plus `<Stars>` from drei, whose opacity follows `starsOpacity`. Set `scene.background` or the dome so there's no seam at the fog boundary.
- `environment/ground.tsx`: a large circular floor (`groundColor`), receiving shadows, with a subtle radial fade or grid ring so the arc reads clearly. Keep it minimal (monochrome look, matching the site).
- `environment/lights.tsx`: one **directional sun** (color, intensity, position derived from `sunElevationDeg`/`sunAzimuthDeg`, `castShadow`, shadow camera sized to the arc, sensible `shadow-mapSize` (2048 max), `shadow-bias` tuned so there's no acne) plus ambient (and a hemisphere light if it helps). Use drei's `<SoftShadows>` **or** `<AccumulativeShadows>`/contact shadows (pick the cheaper option that looks soft, and note the cost; Phase 11 may downgrade it).
- `environment/fog.tsx` (or inline): `<fog>` color and near/far from the config.
- `stations/station.tsx`: a placeholder per station: a rounded **pedestal** (cylinder) plus a floating **label** (drei `<Text>` with a bundled or default font, or `<Html>` chip; prefer `<Text>` with **no network font fetch** if possible; note what you used) and a soft **accent ring** on the floor. The active station is visibly emphasized (ring brightens, label scales slightly, subtle emissive pulse, and the pulse must respect reduced motion). Stations are **clickable** (R3F `onClick`, pointer cursor on hover) → `goToStation(id)`. Hover state is cosmetic only.
- `stations/stations.tsx`: maps over `STATION_ORDER`. Stations whose section has no data are rendered **dimmed and non-interactive** (using the availability flags).
- `camera-rig.tsx`: see Step 5.
- `use-scene-theme.ts`: see Step 6.
- Everything is **plain placeholders**: no GLB assets in this phase, no robot, no custom textures. Use `meshStandardMaterial` with theme-driven colors.

## Step 5: Camera rig with GSAP (`src/three/camera-rig.tsx`)
- Install/use `gsap` (core only; no paid plugins). Register nothing that needs a club plugin.
- The rig is a component inside the Canvas that reads `currentStation` from the store (via a selector plus `subscribe`) and animates **camera position and look-at target** to the pose for that station (or `HOME_CAMERA` when null).
- Animate a **proxy object** (`{ px, py, pz, tx, ty, tz }`) with GSAP and apply it to the camera in `useFrame` (`camera.position.set`, `camera.lookAt`). Don't tween `camera.rotation` directly, which causes flips.
- Duration ≈ 1.4 s, `power2.inOut` easing. **Interruptible**: a new target kills the previous tween (`gsap.killTweensOf`/`tween.kill()`) and starts from the current pose with no jump. Set `isTransitioning` true on start and false on complete (and on kill, via `onInterrupt` or cleanup).
- **Reduced motion:** if `prefers-reduced-motion: reduce`, set the pose with duration ~0 (instant), and disable idle camera sway.
- A very subtle **idle drift/parallax** (a few cm, driven by the pointer, damped) is optional polish; skip it if it complicates the tween. If included, it must be additive on top of the tween and disabled for reduced motion.
- Clean up on unmount (kill tweens; no leaks under React Strict Mode double-mount in dev).

## Step 6: Theme-driven scene (`src/three/use-scene-theme.ts`)
- Read the phase from the Phase 6 store: inside the Canvas, use `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` (the hook `usePortfolioTheme()` is fine if the provider context reaches into the Canvas. **R3F's reconciler does not forward React context from outside the `<Canvas>`**, so verify this. If the hook returns defaults inside the Canvas, switch to the store functions or re-provide context. Record the outcome with `/remember`, since this is a classic gotcha).
- Convert `SceneConfig` hex strings into `THREE.Color` once (memoized per phase), and **lerp** current → target values over ~1.2 s in `useFrame` (colors with `Color.lerp`, numbers with `MathUtils.damp`) whenever the phase changes (switcher, clock re-check, cross-tab). **No pop.** Apply to: sky colors, fog color and range, sun color, intensity and direction, ambient, ground color, tone-mapping exposure (`gl.toneMappingExposure`), and star opacity.
- Pre-create reusable `Color`/`Vector3` objects outside the frame loop and avoid allocations inside `useFrame`.
- Ignore `bloomIntensity` (Phase 11).
- Also reflect the **mode** in the HUD overlay (not needed in the scene).

## Step 7: Loading screen and mounting
- `src/three/loading-screen.tsx` (`"use client"`): uses drei's `useProgress` (**it must be rendered outside the Canvas**, in the DOM overlay). Shows a polished full-screen overlay: monochrome with phase accent, the owner's name, a thin progress bar and `NN%`, plus a short caption ("Preparing your tour…"). `role="status"` with `aria-live="polite"` (announce at coarse steps, not every percent). Fades out when `status === "ready"` and the first frame has rendered, then unmounts (`pointer-events-none` while fading). No flash of overlay if everything loads instantly (a tiny delay before showing, or `opacity` transition).
  - **Honest progress:** with no heavy assets yet, `useProgress` will jump to 100%. That's expected. Ensure the screen shows for a minimum time that avoids flicker (≈ 400 ms, skipped under reduced motion) and doesn't stall. Phase 9 will add the GLB, which makes the bar meaningful.
- `src/three/tour-experience.tsx` (`"use client"`): composes `<LoadingScreen/>`, `<TourCanvas/>`, and the HUD (Step 8). **Dynamic import:** `const TourCanvas = dynamic(() => import("./tour-canvas"), { ssr: false, loading: () => null })` (the default-export rule applies to `dynamic` targets, so use a named-to-default re-export or `.then(m => m.TourCanvas)` as the docs show). `three`/R3F/drei/gsap must be **absent from the initial JS of any other route** (`/classic`, `/admin`, `/projects/*`). Verify with the build output.
- `src/app/page.tsx`: server component. Fetches `getPublicPortfolio()`, renders `<TourExperience data={subset} />` inside `<Suspense fallback={<Landing …/>}>`, and a `<noscript>` with the landing. Pass **only the serializable subset**. If `profile` is null, show the existing "Coming soon" state and don't mount the canvas. Keep `generatedAt`/`UpdatedAt` out of the 3D screen (move it into the landing component).
- Page chrome: root container `fixed inset-0` (or `h-dvh`) with `overflow-hidden`; use `dvh` units (mobile browser bars).
- **Metadata:** `/` keeps its current metadata. Don't add SEO changes (`/classic` is the indexed path; Phase 12 revisits canonical choices).

## Step 8: Minimal HUD (DOM, over the canvas)
Not the Phase 10 chips or panels, just enough to **drive and verify** the foundation. Keep it polished and subtle, and every control is a real `<button>` (keyboard accessible, visible focus, `aria-label`, ≥ 44px targets):
- Top-left: the owner's name (small) and a "Skip tour → /classic" link (always visible; this is the accessibility escape hatch).
- Top-right: the existing `<ThemeSwitcher />`.
- Bottom-center: **◀ Prev · station name (n/6) · Next ▶** plus a **Home/Overview** button. They call the store actions; they're disabled while `status !== "ready"`. Announce the current station in an `aria-live="polite"` region.
- Keyboard: `←`/`→` move between stations, `Esc` returns to overview, but only when focus isn't in an input, and ignoring key repeat spam during a transition (or queue the latest one). `Tab` order stays sensible, and the canvas is **not** a focus trap (give it `aria-hidden` or `role="img"` with a label, per your judgment, since the HUD is the accessible interface).
- Respect `prefers-reduced-motion` for HUD animation.
- `/` has no scroll and no pointer-lock. Touch: tapping a station works, and drags don't need to move the camera in this phase (Phase 11 does touch controls). Don't enable `OrbitControls`.

## Step 9: Dev/diagnostics (small)
- Optional: a **dev-only** FPS/stats readout (drei `<Stats />`) behind `process.env.NODE_ENV === "development"` **and** a `?debug` query param. Must be tree-shaken from production and must not break the static `/`. Because `searchParams` access would make `/` dynamic, **do this client-side** (`useSearchParams` inside a Suspense boundary, or `window.location` in an effect), or skip it. Don't let `/` become dynamic. Verify the build symbol.
- Note GPU/CPU cost observations (triangle count, draw calls via `gl.info`) in a code comment or in the memory entry. These are the Phase 11 baseline.

## Constraints
- pnpm only. New dependencies are limited to the list in Step 0 (ask the owner before installing; stop if the release-age policy blocks any). No `@react-three/postprocessing`, `leva`, physics, or `@react-three/rapier` (Phase 11 decides post-processing).
- **No migrations.** Don't change the schema, auth, uploads, the public data layer (`src/db/*`), admin, `/classic`, project pages, or the theme architecture (`src/theme/*` stays as is; only read from it. If you must add a field to `SceneConfig`, stop and ask).
- No GLB/texture assets, no robot, no speech, no panels, no deep links, no voice.
- Client components never import `@/auth`, `@/db`, or `src/server/*`. `three`, R3F, drei, gsap, and zustand are imported **only** from client modules under `src/three`, `src/store`, and the HUD components.
- Never read the clock, cookies, or headers on the server for this page. `/` stays prerendered (same static/partial-prerender symbol as before; report it).
- No allocations inside `useFrame`, and no per-frame React state updates (use refs and the store's `getState()`).
- TypeScript strict, no `any`. Named exports (default only where Next requires it or `next/dynamic` needs one). Tailwind tokens for the DOM; hex only inside `scene.ts` (already) and where you convert to `THREE.Color`.
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go. Don't start Phase 9.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. Report the build symbol for `/` (unchanged from Phase 7), and installed versions of `three`, `@react-three/fiber`, `@react-three/drei`, `gsap`, `zustand`. `pnpm run db:generate` reports no changes.
2. **Bundle isolation:** from the build output (route table and/or `.next` analysis), show that `/classic`, `/projects/[slug]`, and `/admin` do **not** include `three`/R3F/drei/gsap in their initial JS, and that the 3D chunk loads lazily on `/` only. Report the first-load JS for `/` and the size of the lazy chunk.
3. **Server HTML:** `curl http://localhost:3000` (production server) contains the `h1` (owner's name), the headline, the `/classic` link, and **no** `*_key`, `phone`, or `createdAt`. JS-off shows the landing (state how you checked).
4. **Pure logic tests** (a throwaway script in the scratchpad, not committed; show the output): store `next`/`prev` index math including edges; `getStationCameraPose` for all 6; the 6 stations lie on the arc (equal radius from the center within tolerance, ordered left to right, all facing the center); `STATION_ORDER` matches the DB enum values.
5. **Scene boots:** in a real browser, `/` shows the loading screen → fade → the scene with floor, sky, fog, soft shadows, and 6 labeled pedestals in an arc. No console errors or warnings (React hydration, WebGL, R3F, or `THREE.*` warnings). No hydration mismatch. If you can't run a GPU browser, say so plainly and give the owner exact steps. Do not claim visual results you could not see.
6. **Theme-driven:** switching Auto / Dawn / Morning / Afternoon / Evening / Night changes sky, fog, sun direction/color/intensity, ground, and stars **smoothly (~1 s, no pop)**; the choice persists across reload; the clock re-check flips the scene without a reload. State how you verified.
7. **Camera rig:** the Prev/Next/Home buttons, arrow keys, `Esc`, and clicking a station all move the camera smoothly to the right pose. Rapid repeated input never jumps or breaks (interruptible). With reduced motion, moves are instant. No tween leaks after navigating away and back (Strict Mode double-mount OK).
8. **Accessibility:** every HUD control is keyboard operable with visible focus; the live region announces the station; "Skip tour" works; the loading overlay is `role="status"`; contrast of HUD text over the scene meets AA in all five phases (give the numbers, or use solid/blurred chip backgrounds so it holds regardless of the scene).
9. **Performance baseline:** report the FPS on this machine (drei `Stats` or the browser performance panel) with the idle scene, the triangle and draw-call counts (`gl.info.render`), and shadow map size. No per-frame allocations (`useFrame` review).
10. `/classic`, `/projects/<slug>`, and `/admin` are unchanged in behavior. `/` still builds as a static/PPR page. No client component imports `@/db/*`.
11. `pnpm run dev` works with no WebGL context-lost warnings after repeated hot reloads (note any dev-only quirks with `/remember`).

Items 5–8 and 11 need a GPU browser. Run what you can (typecheck, build, curl, pure-logic scripts). For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner.

## Finish
Run `/phase finish 8`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 8 3d scene foundation` (never `.env.local`). Don't start Phase 9.
