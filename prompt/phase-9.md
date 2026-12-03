# Phase 9 Prompt: The Robot Tour Guide

> Run with `/phase start 9` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 9 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 9: no welcome question or option chips, no station content panels, no `?station=` deep links, no voice (all Phase 10); no adaptive DPR, demand frameloop, post-processing, or mobile touch controls (Phase 11).

## Goal of this phase
Put a living **robot tour guide** into the Phase 8 scene:
1. A **CC0 rigged robot** (GLB), compressed to a small, self-hosted file, loaded with `useGLTF` and animated with `useAnimations`, with **crossfades** between clips (idle, wave, walk/run, point-like gesture, talk) plus procedural **turning**.
2. A **pure, tested state machine**: `idle → greeting → walking → arriving → talking → idle`, driven by the existing Zustand tour store. Every station change makes the robot **walk** there, and it can be interrupted.
3. The robot **walks along a safe path** to the selected station, turns smoothly, matches its foot speed to the clip, and arrives **together with the camera**.
4. The robot's **head looks at the visitor** (the camera), clamped and damped, layered on top of the animation.
5. A **speech bubble** with **typewriter text** from `guideScript` lines for the current station. It's accessible (screen readers get whole lines, not letters), skippable, and respects reduced motion.
6. **Graceful failure**: if the model fails to load, the tour still works with a simple primitive stand-in.

## Current state (verified, from Phase 8)
- Next.js **16.5.0** (`cacheComponents: true`), React **19.3.1**, `three` **0.187**, `@react-three/fiber` **9.8**, `@react-three/drei` **10.7**, `gsap` **3.15**, `zustand` **5.1**. pnpm has a **minimum-release-age policy** (`pnpm-workspace.yaml` → `minimumReleaseAgeExclude`); if it blocks a package, **stop and ask the owner**.
- `/` (`src/app/page.tsx`, server) fetches `getPublicPortfolio()` and passes a small serializable `TourData` (`src/three/tour-data.ts`: `fullName`, `headline`, `guide: {station, title, lines}[]`, `available`) to the client `TourExperience` (`src/three/tour-experience.tsx`). That lazy-loads `TourCanvas` (`dynamic(..., { ssr: false })`), detects WebGL, wraps the canvas in a `CanvasBoundary` (on error, it falls back to the landing), and has a 12 s ready timeout. It renders `LoadingScreen` (drei `useProgress`), a `labelPortal` overlay div, and `TourHud`.
- `src/three/tour-canvas.tsx`: `<Canvas shadows="percentage" dpr={[1,2]} frameloop="always">` with ACES tone mapping. **Note:** in three 0.187 `PCFSoftShadowMap` is removed, so keep `"percentage"`.
- `src/three/scene.tsx`: `LiveThemeContext` (lerped theme values, driven by `ThemeDriver`'s `useFrame`, **mounted first so its frame callback runs first**), sky, stars, lights, ground, `Stations` inside `<Suspense>`, `CameraRig`, `ReadySignal` (calls `setReady()` after 2 rendered frames), and a dev-only `?debug` `<Stats/>`.
- `src/three/stations.ts` (pure, no `three`): `STATIONS: Record<StationId, StationDef>` on an arc (`ARC_RADIUS = 9`, `ARC_SPAN_DEG = 160`, About on the left (-x) to Contact on the right (+x), stations at `z = -9·cos θ`, i.e. behind the origin), `facingY`, `HOME_POINT = [0,0,0]` ("where the robot will spawn"), `HOME_CAMERA`, `getCameraPose(id | null)`. Station camera poses deliberately leave **room on the right of frame** for the robot and the Phase 10 panel.
- `src/three/camera-rig.tsx`: GSAP tweens a proxy `{px,py,pz,tx,ty,tz}` to the pose for `currentStation`, applied in `useFrame`. Fixed `DURATION = 1.4` s, interruptible, reduced motion → instant, and it sets `isTransitioning`.
- `src/store/tour-logic.ts` (pure): `STATION_ORDER`, `StationId`, `StationAvailability`, `isStationId`, `stepStation`, `stationNumber`. `src/store/tour-store.ts` (Zustand, usable outside React): `currentStation`, `status: "loading"|"ready"|"touring"`, **`guideState: "idle"|"greeting"|"walking"|"talking"` (typed placeholder: this phase owns it)**, `isTransitioning`, `available`; actions `setReady`, `setAvailable`, `goToStation`, `goToOverview`, `next`, `prev`, `setTransitioning`, `setGuideState`, `reset`; selectors `select*`.
- `src/components/tour/tour-hud.tsx`: Skip tour link, `ThemeSwitcher`, Prev / station (n/6) / Next / Overview buttons, `←`/`→`/`Esc` keys (it ignores typing targets and open menus), an `aria-live` station announcement.
- Seeded `guide_script` rows (`scripts/seed.ts`): one per station, 2–3 short plain-text `lines` each (e.g. about: "Hi! I'm Rahul's guide. Let me show you around."). The admin edits them in `/admin` (Phase 3). Lines are **plain text**; never render them as HTML or markdown.
- No models in `public/`. No `@gltf-transform/*` installed.
- Owner standing requirement: **every new screen must look modern and polished**; the bubble is a design piece, not a debug box.

---

## Step 0: Prerequisites (required; ask the owner where indicated)
1. Read `.claude/memory/index.md` and `working.md`. If **Phase 8 is not committed** or its browser checks are pending, **stop** and ask the owner to finish and commit it (`feat: phase 8 3d scene foundation`), then `/consolidate end-of-phase 8`. Don't mix phases in one commit.
2. Read and follow (local sources over memory):
   - R3F docs on `useFrame` **priority**: a **positive priority takes over rendering** (R3F stops auto-rendering). Don't use positive priorities. Order frame callbacks by **mount order** instead (as `ThemeDriver` already does). Verify in `node_modules/@react-three/fiber` (README or types) and record it with `/remember` if it isn't already in memory.
   - drei `useGLTF` signature in `node_modules/@react-three/drei` (types or README): the `useDraco` / `useMeshopt` parameters, `useGLTF.preload`, and where the **Draco decoder is fetched from by default** (a Google CDN). We will **not** use Draco (an external runtime dependency); we use **Meshopt**, whose decoder ships with three.
   - drei `useAnimations` (returns `actions`, `mixer`, `names`; when the mixer updates).
   - three `AnimationAction` (`fadeIn`, `fadeOut`, `crossFadeTo`, `setLoop(LoopOnce)`, `clampWhenFinished`, `timeScale`, `reset`) and `SkeletonUtils.clone` (`three/examples/jsm/utils/SkeletonUtils.js`, or the drei/three-stdlib re-export). Only needed if you clone; see Step 3.
   - Next: `api-reference/file-conventions/public-folder.md` (static files and caching headers for `public/`). Ask the `next-docs-expert` agent if unsure.
3. **Choose the robot (ask the owner with AskUserQuestion; present these options):**
   - **A (recommended): "RobotExpressive"** by Tomás Laulhé (Quaternius), modified by Don McCurdy, **CC0**, distributed in the three.js repository (`examples/models/gltf/RobotExpressive/RobotExpressive.glb`). It's a rigged humanoid robot (~0.45 MB) with built-in clips (expect names like `Idle`, `Walking`, `Running`, `Wave`, `ThumbsUp`, `Yes`, `No`, `Jump`, `Dance`, `Sitting`, `Standing`, `Punch`, `Death`; **verify, don't assume**). No textures, so no texture compression is needed. No account or retargeting needed.
   - **B: the owner's own CC0 rigged robot + Mixamo clips** (idle, wave, walk, turn, point, talk). Mixamo needs an Adobe account and a **humanoid** rig, the owner downloads the FBX clips manually, and they must be converted and merged into one GLB (e.g. Blender). The session can't do the Mixamo part. Only choose B if the owner already has the files ready; then they place the GLB at `assets/models/source/robot.glb`.
   - If **A**: after the owner approves, download the file **from a pinned three.js release tag** (not `dev`/`master`; pick a recent `rNNN` tag and record it) with `curl -L` into a **new empty directory in the scratchpad**, then copy it to `assets/models/source/robot.glb`. It's binary data and is never executed. Verify it parses (Step 1) before using it.
4. **Tooling (ask the owner before installing):** `@gltf-transform/cli` as a **devDependency** (`pnpm add -D @gltf-transform/cli`) for `inspect` and `optimize`, and **only if needed** `@gltf-transform/core` / `@gltf-transform/extensions` / `meshoptimizer` for a scripted pipeline. If the release-age policy blocks any of them, stop and ask; don't add exclusions yourself. Don't use `npx`.

## Step 1: Inspect and record the asset (`assets/models/`)
1. Run `pnpm exec gltf-transform inspect assets/models/source/robot.glb` and record: **animation names and durations**, **skin/bone names** (find the **head** and **neck** bones, and the right arm/hand bones), mesh and primitive counts, vertex count, materials, textures, extensions used, bounding box (height in meters; the scene expects a human-ish scale of about 1.6–1.9 m. Compute the uniform scale needed and note it).
2. Create `assets/models/README.md`: source URL **with the pinned tag**, author, license (**CC0**, with a link), download date, the inspect summary above, the clip list, the chosen bone names, and the exact optimize command. Also create `public/models/CREDITS.txt` with the attribution (CC0 doesn't require it, but we credit the author anyway).
3. Write the animation-name findings into memory with `/remember` (imp 4), because Phase 10 will reference them.

## Step 2: Compress (`public/models/robot.glb`)
- Add a script to `package.json`: `"models:optimize": "gltf-transform optimize assets/models/source/robot.glb public/models/robot.glb --compress meshopt --texture-compress webp"`. **Check the flags against `gltf-transform optimize --help` for the installed version** and adjust. Requirements:
  - **Meshopt** geometry and animation compression (`EXT_meshopt_compression`), quantization on. **No Draco** (avoids the CDN decoder). **No KTX2** (needs a self-hosted Basis transcoder; out of scope).
  - Keep **all clips we use** and the **skin**. Make sure `optimize` doesn't prune joints or animations we need (`--prune` keeps used ones; verify with `inspect` afterwards that the clip list and the head bone survived). Resample animations (`resample`) is fine.
  - Textures (if any, i.e. option B) → WebP, max 1024 px.
  - **Budget:** `public/models/robot.glb` **≤ 400 KB** (option A should land far below). Report before and after sizes.
- Re-run `inspect` on the output and confirm clips, bone names, and bounding box are unchanged. Commit **both** the source (`assets/models/source/robot.glb`, so the build is reproducible) and the optimized file. Make sure `assets/` isn't served (it's outside `public/`).
- Files in `public/` are served with conservative cache headers. Use a **content-versioned URL** so we can later cache it aggressively: export `ROBOT_MODEL_URL = "/models/robot.glb?v=<short hash or date>"` from one constant (`src/three/robot/model.ts`), and update the version whenever the file changes. Don't add custom headers in this phase (Phase 11/12).

## Step 3: Load and render (`src/three/robot/`)
Create a `robot/` folder; keep files small and typed:
- `model.ts` (pure constants): `ROBOT_MODEL_URL`, `ROBOT_SCALE`, `ROBOT_HEAD_BONE`, `ROBOT_NECK_BONE` (if present), plus `CLIP_MAP`, a mapping from our **logical clips** to the model's clip names so a model swap is a one-file change:
  ```ts
  export type LogicalClip = "idle" | "wave" | "walk" | "run" | "point" | "talk";
  // Option A example (verify names!): idle→"Idle", wave→"Wave", walk→"Walking", run→"Running",
  // point→"ThumbsUp" (closest gesture; there's no point clip), talk→"Idle" plus procedural talk (Step 6)
  ```
  A pure `resolveClips(available: string[]): { clips: Record<LogicalClip, string | null>; missing: LogicalClip[] }` with **fallbacks** (`run`→`walk`, `point`→`wave`→`idle`, `talk`→`idle`). `idle` and `walk` are **required**: if missing, treat the model as failed (Step 9). In development, `console.warn` the missing optional clips once.
- `robot.tsx` (`"use client"`): loads with `useGLTF(ROBOT_MODEL_URL, false, true)` (Meshopt on, Draco off; **check the exact parameter order in drei 10.7's types**). Call `useGLTF.preload(ROBOT_MODEL_URL, false, true)` at module scope so the download starts as soon as the canvas chunk loads. This makes Phase 8's `useProgress` bar meaningful.
  - There is a **single instance** of the robot, so render `scene` directly with `<primitive object={scene} />`. If React Strict Mode or remounting causes "object already has a parent" or skeleton issues in dev, switch to `SkeletonUtils.clone(scene)` in a `useMemo` and record which one worked with `/remember`.
  - Traverse once (in `useMemo`/`useLayoutEffect`, never per frame): `castShadow = true` on meshes; **skinned meshes:** set `frustumCulled = false` (their bind-pose bounds are wrong while animating, so they'd pop out of view). Leave `receiveShadow` off on the robot (cheaper, avoids self-shadow acne).
  - Apply `ROBOT_SCALE`. Place the robot's feet on the ground (y = 0), checked against the bounding box.
  - Optional polish (keep it cheap): eyes/visor emissive intensity driven by the live theme (brighter at night, off by day), using the `LiveThemeContext` value. Read it in `useFrame` from refs; no React state.
- `use-robot-animation.ts`: wraps `useAnimations(animations, groupRef)`. Exposes `play(clip: LogicalClip, opts?: { loop?: boolean; fade?: number; timeScale?: number })`, which **crossfades** from the current action: `next.reset().setEffectiveWeight(1).fadeIn(fade)` and `current.fadeOut(fade)` (or `crossFadeTo` with warp off; pick one and use it everywhere). Default fade **0.25 s** (0.15 s into walk/run, 0.35 s back to idle). One-shot clips (`wave`, `point`) use `LoopOnce` + `clampWhenFinished = true` and report completion through the mixer's `"finished"` event (filter by action; remove the listener on cleanup). **Never** call `play` every frame: only on state changes.
  - Playing the same clip again must be a no-op (no restart flicker), except one-shots that are explicitly re-triggered.

## Step 4: The guide state machine (pure: `src/three/robot/guide-machine.ts`)
No React, no `three`. Unit-testable. This is the brain; components only feed it events and render its state.
- **States:** `idle` (at home or a station), `greeting` (wave, one-shot), `walking` (moving along a path; uses `walk` or `run`), `arriving` (turning to face the visitor + `point` one-shot), `talking` (speech bubble active; `talk` posture).
- **Context:** `location: "home" | StationId` (where the robot currently is or last arrived), `target: "home" | StationId | null`, `lineIndex: number`, `hasGreeted: boolean`.
- **Events:** `READY` (scene ready), `GREET_DONE`, `GO_TO { target }` (station or `"home"`), `ARRIVED`, `GESTURE_DONE`, `NEXT_LINE`, `SPEECH_DONE` (last line acknowledged or auto-finished), `SKIP` (end speech now), `RESET`.
- **Transitions (implement exactly; document them in a top-of-file comment and an ASCII diagram):**
  - `idle` + `READY` (first time, `!hasGreeted`) → `greeting` (set `hasGreeted`).
  - `greeting` + `GREET_DONE` → `idle`.
  - `greeting` + `GO_TO` → `walking` (the visitor can't be blocked by the wave).
  - `idle` / `talking` / `arriving` + `GO_TO t` with `t !== location` → `walking` (`target = t`, `lineIndex = 0`). If `t === location`: no-op (or re-start `talking` at line 0 if at a station and idle; pick one, document it).
  - `walking` + `GO_TO t` → `walking` with the **new target** (retarget mid-walk; no stop).
  - `walking` + `ARRIVED` → `arriving` if the target is a station, `idle` if `"home"`. Set `location = target`, `target = null`.
  - `arriving` + `GESTURE_DONE` → `talking` if the station has ≥ 1 non-empty line, else `idle`.
  - `talking` + `NEXT_LINE` → same state, `lineIndex + 1`; past the last line → `idle`.
  - `talking` + `SKIP` / `SPEECH_DONE` → `idle`.
  - Any + `RESET` → initial state.
  - Every other (state, event) pair is **ignored** (returns the same object, so a `===` check tells subscribers nothing changed).
- Export `transition(state, event, ctx: { linesFor(station): number })` and `initialGuideState`.
- **Store integration (`src/store/tour-store.ts`):** replace the placeholder `GuideState` type with the machine's state (`guide: GuideMachineState`), add `dispatchGuide(event)`, and keep selectors granular (`selectGuideMode`, `selectGuideLine`, …). **Wire `goToStation` / `goToOverview` / `next` / `prev`** so they also dispatch `GO_TO` (overview → `"home"`). `reset()` dispatches `RESET`. `HUD`, keys, and station clicks keep working unchanged, because they already call these actions. Keep the pure helpers in `tour-logic.ts` untouched unless a test proves a bug.
- `available` still gates stations: `GO_TO` an unavailable station is rejected **before** the machine (as `goToStation` already does).

## Step 5: Walking (`src/three/robot/path.ts` pure + `robot-mover.tsx`)
**Path planning (pure, no `three`; use `Vec3` tuples from `stations.ts`):**
- The robot walks on an **inner track**: a circle of radius `TRACK_RADIUS ≈ 6.4` (inside the pedestals at 9, clear of their footprint), so it never walks through a pedestal.
- **Stand point** per station: on the track at the station's angle, shifted slightly so the robot stands **to the right of the pedestal from the camera's point of view**, in the space Phase 8 left free. Derive it from `STATIONS[id]` and the camera pose, and verify by rendering. Export `getStandPoint(id)` and `getStandFacing(id)` (yaw to face roughly the camera, ±20° toward the pedestal).
- `planPath(from: Vec3, to: "home" | StationId): Vec3[]`:
  - home → station: radial segment from `HOME_POINT` to the track at the station's angle, then the stand point.
  - station → station: **along the track arc** (sampled every ~0.5 m, shortest angular direction within the 160° span), then the stand point.
  - station → home: the reverse of the first.
  - **Mid-walk retarget:** plan from the robot's **current position** (project it onto the track if it's on the track, or go radially to the track first if it's on a radial segment). There are no sharp U-turns beyond what turning-in-place handles.
- `pathLength(points)` and `travelSpeed(length)`: walk at **1.4 m/s** for paths ≤ 5 m. Longer paths use the `run` clip at a speed chosen so that **travel time ≤ 3.2 s** (cap at ~4.5 m/s). Return `{ clip: "walk" | "run"; speed; duration }`.
- **Foot sliding:** set the walk/run action's `timeScale = speed / clipNativeSpeed`, where `clipNativeSpeed` is measured once (stride length ÷ clip duration, estimated from the clip's root or foot motion, or tuned by eye and stored as a constant in `model.ts` with a comment). Clamp `timeScale` to 0.6–1.8.

**Mover (`robot-mover.tsx`, inside the Canvas, client):**
- Owns the robot's `group` transform in **refs** (no React state per frame). In `useFrame((_, dt))`, with `dt` clamped to 0.1:
  - Follow the waypoint list at constant speed (advance a distance-along-path accumulator; interpolate between points).
  - **Heading:** damped yaw toward the movement direction (`MathUtils.damp` on the shortest angle; handle the ±π wrap). If the required turn at start is **> 100°**, **turn in place** first (~0.4 s, idle or a slow walk with `timeScale` 0.5), then walk. This is the procedural "turn".
  - Ease in and out over the first and last ~0.4 m (speed ramps), and crossfade `idle → walk/run` at start and `walk/run → idle` about 0.25 s before the end.
  - On reaching the end: snap to the exact stand point, rotate (damped) to `getStandFacing`, then dispatch `ARRIVED` **once**.
- **Camera sync:** the camera must arrive with the robot. Add `transitionDuration` to the store (set when a walk is planned: `clamp(duration, 1.4, 3.4)`). Change `CameraRig` to read it **instead of the fixed 1.4 s** (keep 1.4 as the default for non-walk moves and reduced motion). This is the only camera-rig change allowed. Keep its interruptibility.
- **Reduced motion:** no walking. Fade the robot out (~150 ms, or instantly), place it at the stand point, fade in, and dispatch `ARRIVED`. The camera move is already instant. Gestures still play but without the wave (go straight to `talking`), and the typewriter shows full lines (Step 7).
- **Visibility / tab hidden:** large `dt` after returning to the tab must not teleport the robot through pedestals (the clamp handles it; verify).

## Step 6: Head look-at (`src/three/robot/use-head-look.ts`)
- Find the head bone by name (`ROBOT_HEAD_BONE`) once. Store its **rest local quaternion**.
- **Run after the animation mixer has written the pose**, every frame: drei's `useAnimations` updates the mixer in its own `useFrame`. Call `useHeadLook` **after** `useAnimations` in the same component (or mount the component later) so its callback runs later in the same frame. **No positive priorities** (see Step 0). Verify by toggling it: the head must not fight the animation (no jitter).
- Compute the direction to the **camera position** in the head's parent space. Get the yaw and pitch relative to the animated pose, **clamp yaw ±55°, pitch −20°…+25°**, and apply as an **additive** rotation (multiply the animated local quaternion by a small `Quaternion` from those angles), damped over ~0.25 s via `slerp` with a frame-rate-independent factor (`1 - Math.exp(-k * dt)`).
- If the camera is **behind** the robot (yaw beyond ~110°), blend the look weight to 0 (face forward) instead of snapping.
- Weight: 1 while `idle`/`talking`/`arriving`, **0.4** while `walking` (look ahead mostly), 0.6 during `greeting`. Blend weight changes smoothly.
- If there's a neck bone, split the rotation 40% neck / 60% head for a natural look (optional).
- **Talk posture:** while `talking` **and** the typewriter is typing, add a subtle procedural head bob (±3° pitch at ~4 Hz, damped) on the same head bone. Under reduced motion: no bob.
- Pre-allocate all `Vector3`/`Quaternion`/`Euler`/`Matrix4` objects outside `useFrame`.

## Step 7: Speech bubble with typewriter (`src/components/tour/speech-bubble.tsx` + `src/three/robot/speech-anchor.tsx`)
**Positioning:** a DOM bubble anchored to the robot's head in screen space. Use drei `<Html>` attached to an anchor `Object3D` above the head (~0.35 m above the head bone's world position, updated each frame), **portaled into the existing `labelPortal` div** in `TourExperience` (Phase 8 created it so overlays share one DOM layer). If `<Html>` with `portal` is awkward, project the anchor yourself in `useFrame` (`vector.project(camera)`) and write `transform: translate3d(...)` to the bubble's ref, **without React state per frame**. Pick one approach and record it with `/remember`.
- Keep the bubble **inside the viewport** (clamp with a 16 px margin) and flip it to the robot's other side if it would cover the HUD bar. Hide it while the robot is off-screen or behind the camera.

**Content and behavior:**
- Shows the current line `guide[station].lines[lineIndex]` (from `TourData.guide`; match by `station`) **only in the `talking` state**. Render as **plain text** (React text node; no `dangerouslySetInnerHTML`, no markdown). Trim; skip empty lines. Optional: show the station `title` as a small eyebrow label.
- **Typewriter:** reveal characters at **~40 chars/s**, with short extra pauses after `,` (80 ms) and `.!?` (200 ms). Drive it with `requestAnimationFrame` plus elapsed time (frame-rate independent; not `setInterval` per char), and update React state at most once per frame. Split by **grapheme** (`Intl.Segmenter`, falling back to `Array.from`) so emoji don't break.
- **Advance:**
  - A "Continue" (`›`) button in the bubble (real `<button>`, ≥ 44 px, `aria-label="Next line"`; on the last line, `aria-label="Done"` with ✓).
  - Clicking or pressing the button while typing **completes the line instantly**; pressing again goes to the next line (`NEXT_LINE`).
  - **Keyboard:** `Enter`/`Space` when focus is on the bubble button (native). **Don't** steal `Space`/`Enter` globally. The HUD's `←`/`→`/`Esc` keep working; `Esc` while talking → `SKIP` and stay at the station (the second `Esc` goes to overview, per the existing HUD behavior). Coordinate with `tour-hud.tsx` so one `Esc` press doesn't do both.
  - **Auto-advance** after a line is fully shown: wait `clamp(1200 + 55 ms × chars, 2500, 7000)` ms, then `NEXT_LINE`. **Pause** auto-advance while the pointer hovers the bubble, while it has focus, and while the tab is hidden. After the last line, the bubble closes with `SPEECH_DONE` → `idle`.
  - Interrupt: any `GO_TO` closes the bubble immediately (the machine leaves `talking`).
- **Accessibility:**
  - The animated text is `aria-hidden="true"`. A visually hidden sibling with `role="status"`, `aria-live="polite"`, `aria-atomic="true"` receives the **whole line once** when it starts. That way screen readers hear full sentences, never letter by letter.
  - Don't move focus to the bubble automatically (it would hijack keyboard users). The bubble button is reachable by `Tab`, placed logically after the HUD controls.
  - Contrast: the bubble uses solid `bg-background` (or ≥ 95% opacity with blur) and `text-foreground`, so it meets AA regardless of the scene, in all five phases and both modes. Use a subtle phase-accent border or tail.
  - **Reduced motion:** no typewriter (show full lines), no bubble entrance animation, and auto-advance timing unchanged.
- **Design:** a modern rounded card (`rounded-2xl`), soft shadow, a small tail pointing to the robot, max width ~320 px (~260 px on small screens), `text-sm`/`text-base` with comfortable line height, entrance scale/fade 150 ms. A subtle blinking caret while typing (disabled with reduced motion). It must look like part of the product, not a tooltip.

## Step 8: Greeting and idle life
- On `READY` (Phase 8 `ReadySignal` → `setReady()`), dispatch `READY` → `greeting` → `wave` one-shot at home, facing the camera → `GREET_DONE` → `idle`. **No speech** during the greeting (Phase 10 owns the welcome question). If the visitor acts during the wave, `GO_TO` interrupts it.
- **Idle variety (subtle):** in `idle`, every 8–14 s (randomized, but use a seeded or deterministic sequence in tests), play a tiny one-shot if the model has one (e.g. `Yes`/look-around), or a small procedural look-around via the head look target. Never during `talking`/`walking`. Disable it under reduced motion.
- When the visitor goes to the overview (`GO_TO "home"`), the robot walks back home and idles facing the camera.

## Step 9: Failure handling and loading
- Wrap the robot in its **own** error boundary and `<Suspense>` **inside** the Canvas so a model failure **doesn't** trigger Phase 8's `CanvasBoundary` (which drops the whole tour). On error, or if `resolveClips` reports `idle`/`walk` missing, render `robot-fallback.tsx`: a simple, tasteful primitive guide (capsule body + sphere head with emissive eyes, same scale) that **moves with the same mover** (gliding, no clips; head look still applied to the sphere head) and still triggers speech. Log one `console.error` in development only.
- The `<Suspense fallback>` for the robot is `null`; the Phase 8 loading screen already covers loading. **Make sure `ReadySignal` waits for the robot:** the scene must not report ready (and the loading overlay must not fade out) before the robot has loaded or failed. Adjust the ready logic minimally (e.g. a `robotReady` flag in the store that `setReady` requires), and keep the Phase 8 12 s timeout behavior intact.
- `useProgress` should now show real progress (the GLB is the main download). Confirm the bar moves on a throttled connection.

## Step 10: Tests and diagnostics
- **Pure tests** (a throwaway script in the scratchpad, run with `pnpm exec tsx` if available, or `node --experimental-strip-types`; don't add a test framework without asking):
  - `guide-machine`: every listed transition, ignored events return the same reference, mid-walk retarget, the empty-lines station skips `talking`, `RESET`.
  - `path`: every station pair plus home↔station: all points stay ≥ 1.2 m from every pedestal center (no clipping), paths are continuous (no step > 0.6 m), and the end equals the stand point; mid-walk retarget from a radial segment and from the arc; `travelSpeed` caps duration ≤ 3.2 s.
  - `resolveClips`: Option A names, all fallbacks, missing required clips → failure.
  - Typewriter timing helper (pure part: chars revealed at time t, punctuation pauses, auto-advance delay clamp).
  - Head-look clamp math (pure function from direction → clamped yaw/pitch).
- In `?debug` (dev only, from Phase 8): draw the inner track, stand points, and the current path as thin lines (drei `<Line>`), and show the guide state as text in the stats corner. All tree-shaken from production.
- Performance notes for Phase 11 (put them in the memory entry or a code comment): draw calls and triangles with the robot (`gl.info.render`), FPS at idle and while walking, GLB size, and decode time if measurable.

## Constraints
- pnpm only. New dependencies are limited to `@gltf-transform/*` (dev) and, only if necessary, `meshoptimizer`. Ask first and stop if the release-age policy blocks any of them. No physics, no navmesh library, no `@react-three/postprocessing`, no `leva`, no XState (the machine is hand-written and pure).
- **No migrations.** Don't change the schema, auth, uploads, admin, the public data layer (`src/db/*`), `/classic`, project pages, or the theme architecture (`src/theme/*`, read-only). `TourData` may only gain fields if strictly needed; it already has `guide`. If you need data that isn't in the DTO, stop and ask.
- Allowed Phase 8 edits: `tour-store.ts` (machine wiring, `transitionDuration`, `robotReady`), `camera-rig.tsx` (read `transitionDuration`), `scene.tsx` (mount robot, ready gating), `tour-hud.tsx` (`Esc` coordination only), `tour-experience.tsx` (render the speech bubble DOM layer). Keep each change minimal and explain it in the report.
- **No allocations or React state updates inside `useFrame`.** Per-frame data lives in refs. The store is read with `getState()` in frame loops.
- **No positive `useFrame` priorities.**
- No Draco, no KTX2, no runtime CDN fetches. The model is served from `public/models/` with a versioned URL.
- Guide lines are **plain text**. Never render them as HTML.
- Client components never import `@/auth`, `@/db`, or `src/server/*`. `three`/R3F/drei/gsap/zustand stay out of `/classic`, `/projects/*`, `/admin` bundles.
- TypeScript strict, no `any` (type the GLTF result with a local interface for the nodes/materials you use; `gltfjsx --types` output is acceptable as a **reference** if run via `pnpm dlx`, but don't commit a generated component you didn't review). Named exports (default only where required).
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go: model choice + tag, clip map, `useGLTF` meshopt params, clone vs primitive, `useFrame` ordering, bubble positioning approach, foot-speed constant. Don't start Phase 10.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`: all pass. `/` keeps the same build symbol as Phase 8. `pnpm run db:generate` reports no changes. Report installed versions of any new dev dependencies.
2. **Asset:** `assets/models/README.md` and `public/models/CREDITS.txt` exist with source (pinned tag), author, **CC0** license, and the clip and bone lists. `pnpm run models:optimize` regenerates `public/models/robot.glb` reproducibly. Size before and after: **≤ 400 KB**. `inspect` on the output shows `EXT_meshopt_compression`, no Draco/KTX2, all mapped clips present, and the head bone present.
3. **Bundle isolation:** `three`/R3F/drei/gsap and the robot code are absent from `/classic`, `/projects/[slug]`, `/admin` initial JS. The GLB is fetched **only** on `/` after the canvas chunk loads (check the Network tab, or reason from the code and say which).
4. **Pure tests** (Step 10) pass. Show the output.
5. **Loading:** on a throttled connection (DevTools "Fast 4G"), the loading bar progresses with the GLB download, and the overlay doesn't fade before the robot is visible. With the GLB URL temporarily broken (rename, then revert), the **fallback guide** appears and the tour still works; the whole tour does **not** drop to the landing.
6. **Greeting:** on first load the robot waves at home, facing the camera, then idles. Pressing Next during the wave interrupts it cleanly.
7. **Walking:** for every station from home, from each neighbor, and from the far end of the arc: the robot turns (in place if > 100°), walks or runs along the inner track **without passing through pedestals**, has **no visible foot sliding** at walk speed (minor at run speed is acceptable; note it), arrives in the stand point to the right of the pedestal, faces the visitor, and **arrives with the camera** (within ~0.2 s). Rapid Next/Next/Prev mid-walk retargets smoothly (no teleport, no snapping). Overview → the robot walks home.
8. **Animation quality:** crossfades have no T-pose flashes or pops between idle/walk/run/wave/point. The head follows the camera within clamps with no jitter and doesn't fight the animation. Camera behind the robot → the head faces forward gracefully.
9. **Speech:** at each station the bubble types the seeded lines; Continue completes and advances; auto-advance works and pauses on hover/focus/hidden tab; `Esc` skips speech (one press) and then the overview (second press); moving away closes the bubble; it stays on-screen at 320 px, 768 px, and 1440 px widths and never covers the HUD bar. Editing a guide line in `/admin` shows the new line on reload (Phase 5 invalidation, via the existing `TourData`).
10. **Accessibility:** a screen reader (NVDA or Narrator) hears each **full line once** (not letters); the bubble button is reachable by Tab with a visible focus ring; focus is never stolen; reduced motion → no walking animation (teleport with fade), no typewriter, no bob, no idle fidgets; bubble contrast ≥ 4.5:1 in all five phases (state the numbers or why the solid background guarantees it).
11. **Performance:** report FPS at idle and while walking on this machine, draw calls, triangles, and the GLB decode/parse time if measurable. No allocations in any `useFrame` (code review). No new console warnings (three, R3F, React, hydration).
12. Phase 8 behavior is preserved: HUD buttons, keys, station clicks, theme lerp, the 12 s fallback, and `/classic`, project pages, and `/admin` are unchanged. No client component imports `@/db/*`.

Items 5–11 need a GPU browser. Run what you can (typecheck, build, inspect, curl, pure tests). For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner. **Never describe visuals you didn't see.**

## Finish
Run `/phase finish 9`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 9 robot tour guide` (include `assets/models/` and `public/models/`; never `.env.local`). Don't start Phase 10.
