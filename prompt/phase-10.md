# Phase 10 Prompt: Visitor Interaction & Content Panels

> Run with `/phase start 10` in Claude Code, or copy everything below the line into a new session (Sonnet 5.5).

---

You are a senior full-stack engineer working in `d:\learnings\rahul_pradhan` (Windows, Node 22, **pnpm 11**). This is **Phase 10 of 12** of a personal portfolio (roadmap: `prompt/phases.md`). Read `CLAUDE.md` first and follow its hard rules. Do **only** Phase 10. Phase 11 owns these, so leave them out: adaptive DPR, `PerformanceMonitor`, demand frameloop, auto-suggesting the classic view (no WebGL, reduced motion, low memory), mobile touch/orbit controls, post-processing, and Lighthouse/FPS tuning. Phase 12 owns deployment.

## Goal of this phase
Turn the guided scene into something the visitor **drives** and **reads**:
1. **Welcome flow:** after the greeting wave, the robot asks *"What would you like to see?"* in its speech bubble, with **option chips** (real `<button>`s, keyboard accessible).
2. **"What next?" flow:** after a station's lines, the bubble offers the next step (next station, pick another, overview) instead of just closing.
3. **Station content panels:** when the camera arrives at a station, a polished panel with that station's real resume content slides in (About, Experience, Education, Projects, Skills, Contact).
4. **Deep links:** `/?station=projects` opens the tour at that station, and the URL follows the visitor as they move.
5. **"Skip tour"** goes to the matching section of `/classic` (`/classic#projects`).
6. **Optional voice** (`speechSynthesis`), **off by default**, toggled from the HUD.

## Current state (verified, from Phase 9, commit `47ebf1b`)
- Next.js **16.5.0** (`cacheComponents: true`), React **19.3.1**, `three` **0.187**, `@react-three/fiber` **9.8.2**, `@react-three/drei` **10.7.9**, `gsap` **3.15.1**, `zustand` **5.1.0**. pnpm has a **minimum-release-age policy**. This phase needs **no new dependencies**; if you think you need one, stop and ask.
- `/` (`src/app/page.tsx`, server, **static**) calls `getPublicPortfolio()` and renders the server `Landing` (id `landing-root`, the SEO and JS-off view) plus the client `TourExperience` with a small `TourData` (`src/three/tour-data.ts`: `fullName`, `headline`, `guide[]`, `available`). **Never read `searchParams` on the server for `/`**: it would make `/` dynamic.
- `src/three/tour-experience.tsx` (client): WebGL probe, `inert` on the landing, lazy `TourCanvas` (`dynamic(..., { ssr: false })`) in a `CanvasBoundary`, `READY_TIMEOUT_MS = 20000` fallback to the landing, a `labelPortal` overlay div, `LoadingScreen`, `TourHud`, then `SpeechBubble` (in that DOM order).
- `src/store/tour-store.ts` (Zustand module singleton): `currentStation`, `status: "loading"|"ready"|"touring"`, `guide: GuideState` (pure machine), `walk`, `isTransitioning`, `transitionDuration`, `available`, `script` (cleaned guide lines per station), `sceneRendered`, `robotReady`, `speechTyping`; actions `goToStation`, `goToOverview`, `next`, `prev`, `dispatchGuide`, `setGuideScript`, `reset`, and others. `goToStation` already rejects loading, unavailable, and same-station moves. `navigate()` plans the walk and sets the camera duration.
- `src/three/robot/guide-machine.ts` (pure): modes `idle | greeting | walking | arriving | talking`; events `READY, GREET_DONE, GO_TO, ARRIVED, GESTURE_DONE, NEXT_LINE, SPEECH_DONE, SKIP, RESET`. Unhandled pairs return the **same object**. Today `GREET_DONE → idle`, the last `NEXT_LINE`/`SPEECH_DONE` → `idle`, and `ARRIVED` home → `idle`.
- `src/three/robot/use-guide-brain.ts` maps modes to clips (wave, point, talk, idle fidgets). `use-head-look.ts` weights the look by mode. `speech-anchor.ts` (`useSpeechAnchor`) projects the head to screen space and writes a transform to `speechBubbleAnchor.el` (`robot-pose.ts`); **it only runs while `mode === "talking"`** and clamps with `TOP_RESERVED = 76` / `BOTTOM_RESERVED = 104`.
- `src/components/tour/speech-bubble.tsx`: one persistent sr-only live region, `BubbleBody` (positioned wrapper, title eyebrow, `TypedLine`, Continue button that stays mounted), auto-advance (`autoAdvanceDelay`) paused on hover/focus/hidden tab, reduced motion shows full lines. Typewriter helpers are in `src/three/robot/typewriter.ts`.
- `src/components/tour/tour-hud.tsx`: top-left name chip + **"Skip tour" → `/classic`**, top-right `ThemeSwitcher`; bottom nav Prev / label (n/6) / Next / Overview; global keys `←`/`→`/`Esc` (ignores typing targets and open menus). `Esc` while talking → `SKIP`, otherwise overview.
- `src/three/stations.ts`: `STATIONS[id].label`, camera poses that keep the **station left of center** and leave room on the **right** of the frame. `CAMERA_DISTANCE` is 8.6 (Phase 9 change, owner sign-off pending).
- `/classic` sections have ids `about`, `experience`, `education`, `projects`, `skills`, `credentials`, `contact`. Public components to reuse: `Markdown` (`src/components/public/markdown.tsx`, server-safe, safe URL filter), `SocialLinks`, date/period helpers used by the classic sections (find them; don't duplicate).
- `getPublicPortfolio()` returns `profile`, `experiences`, `education`, `projects`, `featuredProjects`, `skillsByCategory`, `certifications`, `achievements`, `guide`, `generatedAt`. These are public DTOs only (no keys, timestamps, or phone).
- Owner standing requirement: **every new screen must look modern and polished.** The panels and chips are the main design work of this phase.

---

## Step 0: Prerequisites
1. Read `.claude/memory/index.md` and `working.md`. `index.md` may still describe an older phase. If **Phase 9's end-of-phase consolidation hasn't run** (no `episodic/phase-09.md`), run `/consolidate end-of-phase 9` first. If the owner hasn't done the Phase 9 browser checks, or hasn't decided the two **open Phase 9 decisions** in working memory (camera distance 6.2 → 8.6, walk/camera durations up to 5.5 s), **ask the owner** (AskUserQuestion) before you start. Don't mix phases in one commit.
2. Read these (local sources over memory):
   - `node_modules/next/dist/docs/app/getting-started/linking-and-navigating.md` → **"Native History API"** (`replaceState` integrates with the router; read `window.location` in handlers instead of `useSearchParams`).
   - `node_modules/next/dist/docs/app/api-reference/functions/use-search-params.md` → **"Prerendering"** (why we **don't** use `useSearchParams` here: `/` must stay static).
   - React docs in your head are fine for passing **Server Component output as props** to a Client Component. Confirm with the `next-docs-expert` agent that a `ReactNode` record prop (`panels`) from a server page into a client component is supported under `cacheComponents`, and that it keeps `/` static.
   - MDN-level facts for `speechSynthesis` (voices load asynchronously via `voiceschanged`; Chrome may block `speak()` before the first user activation; long utterances can stop firing `end`). Record what you verify with `/remember`.
3. **Decisions already made in this prompt** (tell the owner in your plan; they may override before you code):
   - **Panels are a DOM overlay, not drei `<Html>`.** The roadmap said drei `<Html>`. We dock the panel to the screen edge in the existing DOM layer instead, because: long scrollable text inside a 3D-projected element is hard to read and to make accessible; Phase 8 had a `removeChild` crash with drei `<Html>`; and the camera poses already leave the right side of the frame free for it. The robot and the station stay in 3D; the content is HTML.
   - **Panel content is rendered on the server.** `page.tsx` builds one Server Component per available station and passes them to `TourExperience` as `panels: Partial<Record<StationId, ReactNode>>`. Markdown renders on the server (no `react-markdown` in the client bundle) and only DTO data is used. `TourData` stays as it is.
   - **The URL uses `replaceState`, not `pushState`.** Back leaves the tour instead of stepping through stations. It's simpler, and there's no `popstate` sync to get wrong.
   - **Welcome and "what next" wording is code constants**, built from `fullName`. Making it admin-editable would need a schema change and a migration, which is out of scope. Note it as a possible follow-up.
4. Present a short plan (files, machine diagram changes, panel layout at 320 / 768 / 1440 px) and wait for the owner's go-ahead before writing code.

## Step 1: The machine learns to ask (`src/three/robot/guide-machine.ts`)
Add a mode **`asking`**: the robot is standing still and the bubble shows a question with chips. Which question is derived, not stored: `location === "home"` → the welcome question (first time) or "where to next" (afterwards); at a station → "what next".
- New events: `ASK` (visitor asks the guide: robot click or HUD button) and `DISMISS` (close the question, e.g. `Esc`).
- **Changed and new transitions (implement exactly, and update the top-of-file diagram and comment):**
  - `greeting` + `GREET_DONE` → **`asking`** (was `idle`).
  - `talking` + `NEXT_LINE` past the last line → **`asking`** (was `idle`). `talking` + `SPEECH_DONE` → **`asking`**. `talking` + `SKIP` → `idle` (unchanged: `Esc` closes everything).
  - `arriving` + `GESTURE_DONE` with **no lines** → **`asking`** (was `idle`).
  - `walking` + `ARRIVED` at `"home"` → **`asking`** if `hasGreeted`, else `idle`.
  - `asking` + `GO_TO t` (t ≠ location) → `walking` (same as from `idle`). `asking` + `GO_TO location` → no-op (same object).
  - `asking` + `DISMISS` → `idle`. `idle` + `ASK` → `asking`. `ASK` in any other mode → ignored.
  - `RESET` and every other pair: unchanged rules (ignored pairs return the same reference).
- Add `asking` everywhere a `GuideMode` is switched on or compared (`grep -rn "GuideMode\|guide.mode\|\.mode ===" src`). Use exhaustive `switch` statements with a `never` check, so TypeScript finds the places you missed. Specifically:
  - `use-guide-brain.ts`: `asking` plays `idle` and allows idle fidgets (same as `idle`).
  - `use-head-look.ts`: weight **1** while `asking`. No talk bob.
  - `speech-anchor.ts`: position the bubble while `talking` **or** `asking`.
- **Pure helper `src/three/robot/guide-options.ts`** (no React, no `three`): `chipsFor(guide, currentStation, available, labels): Chip[]`, where `Chip = { kind: "station"; id: StationId; label: string; primary?: boolean } | { kind: "overview" } | { kind: "tour" } | { kind: "more" }`. Rules:
  - **Welcome (home, first ask):** `"Show me around"` (`tour`, primary: goes to the first available station), then one `station` chip per **available** station in `STATION_ORDER`.
  - **Home again:** the same, but the primary chip is `"Continue: <next station after the last visited>"` when there is one. Track `lastVisited` in the store, not in the machine.
  - **At a station:** `"Next: <label>"` (primary) if a next available station exists, otherwise `"Back to overview"` (primary). Then `"Pick another"` (`more`), which expands the list of the other available stations, and `"Overview"` (unless it's already the primary).
- **Copy, `src/three/robot/guide-copy.ts`** (pure): `questionFor(kind, firstName)`. Use first-person, friendly, short text, for example: welcome `"Hi, I'm ${firstName}'s guide! What would you like to see?"`, home again `"Where to next?"`, after a station `"What would you like to see next?"`. `firstName` is the first word of `fullName`.

## Step 2: Store wiring (`src/store/tour-store.ts`)
Keep changes minimal and typed:
- `lastVisited: StationId | null`, set when the machine arrives at a station.
- `panelCollapsed: boolean` (default `false`, reset to `false` on every new station) and `setPanelCollapsed`.
- `focusPanelOnOpen: boolean`: set by `goToStation(id, { focusPanel: true })` (chips only), consumed and cleared by the panel when it opens. Arrow keys, HUD buttons, and station clicks **don't** set it.
- Actions `askGuide()` (dispatch `ASK`, but only when `status !== "loading"`) and `dismissQuestion()` (dispatch `DISMISS`).
- Selectors: `selectLastVisited`, `selectPanelCollapsed`, and a derived `selectPanelStation` = `currentStation` when `currentStation !== null && !isTransitioning && guide.location === currentStation`, else `null`. The panel opens when the camera **and** the robot have arrived.
- `reset()` clears the new fields. Don't touch `tour-logic.ts` unless a test proves a bug.

## Step 3: Bubble with question and chips (`src/components/tour/speech-bubble.tsx`)
- Render the bubble for `talking` (unchanged) **and** `asking`. In `asking`: eyebrow = `"Your guide"` at home or the station title, the typed question (`TypedLine`, same reduced-motion rules), then a **chip group**:
  - `role="group"` with `aria-label="Where to go"`. Chips are real `<button type="button">` elements (≥ 44 px tall, `rounded-full`, wrap onto several lines with `gap-2`). The primary chip is filled with `bg-phase-accent text-phase-accent-foreground` and the others are outline. Each has a visible `focus-visible` ring. `"Pick another"` is a disclosure (`aria-expanded`, `aria-controls`) that reveals the extra chips **in place**; focus stays on it.
  - At home, add a quiet text link below the chips: **"Prefer reading? Open the classic view"** → `/classic` (`next/link`).
  - Chips are **usable immediately** (not hidden until the typing finishes). They get a short staggered fade/slide-in (≈ 30 ms per chip, 160 ms each); no animation under reduced motion.
  - Clicking a station chip calls `goToStation(id, { focusPanel: true })`. `tour` goes to the first available station, `overview` calls `goToOverview()`, `more` toggles the list.
  - The live region announces the **question once** (not the chips). There's **no auto-advance and no auto-dismiss** in `asking`: it waits for the visitor.
- **Keyboard focus:** never move focus into the bubble automatically. Chips are plain tab stops after the HUD controls (no roving tabindex). The global `←`/`→` keys keep navigating stations even when a chip has focus. That's acceptable; note it in the report. Keep the existing rule: if the bubble closes while focus is inside it, move focus to a HUD control. **Exception:** if a station chip started the move, the panel takes focus (Step 4).
- **Size:** the welcome bubble with 7 chips must still fit at 320 px. Use a wider bubble in `asking` (`w-[min(340px,calc(100vw-2rem))]`, `sm:w-[380px]`) and let `speechBubbleAnchor` pick up the size (the ResizeObserver already exists).
- **`Esc`** (`tour-hud.tsx`, the only HUD key change): `talking` → `SKIP`; `asking` → `dismissQuestion()`; otherwise `goToOverview()`. One press does exactly one of these.

## Step 4: Station content panels
**Server side, `src/components/tour/panels/` (Server Components, no `"use client"`):**
- One file per station: `about-panel.tsx`, `experience-panel.tsx`, `education-panel.tsx`, `projects-panel.tsx`, `skills-panel.tsx`, `contact-panel.tsx`, plus `build-tour-panels.tsx` exporting `buildTourPanels(portfolio: PublicPortfolio): Partial<Record<StationId, ReactNode>>`. It returns entries **only for available stations** (use the same availability rules as `page.tsx`; factor them into one helper so the two can't drift).
- Import **types only** from `@/db/public-types`. Data comes from the `portfolio` argument, never from a query. Reuse `Markdown`, `SocialLinks`, and the classic sections' date helpers. Don't import the classic section components themselves; they're full-page layouts.
- Content (compact: a panel is a summary, the classic view is the full record). Inside a panel, headings start at `h3`, because the panel shell owns the `h2`.
  - **About:** avatar (`next/image`, 64–80 px, `unoptimized` for SVG-capable UploadThing URLs, per procedural memory), name, headline, location, an "Open to work" badge if `availableForWork`, the bio as `Markdown` with headings starting at level 3, `SocialLinks`, and a résumé button if `resumeUrl`.
  - **Experience:** a vertical timeline: role, company (linked if `companyUrl`), period, location/remote, up to **3 highlights**, and tech chips (max 6, then a `+n` chip).
  - **Education:** degree, field, institution, period, grade. Then **Certifications** (name, issuer, date, credential link) and up to 3 **Achievements**, if any, as compact lists. Credentials have no station of their own.
  - **Projects:** up to **4** cards (`featuredProjects`, padded with other projects if there are fewer than 4): 16:9 cover (`next/image` with correct `sizes`, a neutral placeholder if there's no cover), title, summary, tech chips, and links **"Case study"** → `/projects/[slug]` (`next/link`), **Live** and **Code** (external: `target="_blank" rel="noopener noreferrer"`, with an accessible "opens in a new tab" hint). Footer: "All N projects →".
  - **Skills:** groups (`skillsByCategory`, non-empty only) as chips. Show `level` the way `/classic` shows it.
  - **Contact:** the availability sentence (same wording as `ContactSection`), a primary **mailto** button, a **Copy email** button (a tiny client component: `navigator.clipboard.writeText`, inline "Copied" state for 2 s plus an sr-only status; hide the button if the Clipboard API is missing), `SocialLinks`, and the location.
  - Every panel ends with **"Open in classic view"** → `/classic#<section-id>` (`next/link`).
- `page.tsx`: pass `panels={buildTourPanels(portfolio)}` to `TourExperience`. `/` must stay **static (○)**, so read no request data.

**Client side, `src/components/tour/station-panel.tsx` (`"use client"`, no `three` imports):**
- `TourExperience` receives `panels` and renders `<StationPanel panels={panels} />` **after the `SpeechBubble`** in DOM order (Tab order: HUD → bubble → panel).
- Shows `panels[selectPanelStation]`. If that's `null` or missing, render nothing.
- **Shell:** a `<section aria-labelledby>` (a non-modal region, **not** a dialog: the scene and HUD stay usable). Sticky header: eyebrow "Station n/6" in the phase accent, `h2` with the station title (`script[station].title`, falling back to `STATIONS[id].label`), and a **collapse** button (`aria-expanded`). The body is a scroll area (`overflow-y-auto overscroll-contain`) with a soft fade mask at the bottom while more content is below.
- **Layout:**
  - **≥ 1024 px:** docked right, `w-[min(440px,36vw)]`, `right-6`, between the top HUD (76 px) and the bottom HUD (104 px), `rounded-3xl border bg-background shadow-2xl`. Collapsed: a pill on the right edge ("Show <label>").
  - **< 1024 px:** a bottom sheet above the bottom HUD bar, full width minus 16 px margins. Collapsed by default below 640 px as a **peek** (title plus "Show details", about 96 px tall). Expanded: up to `min(60dvh, 100% - top HUD)`. Don't add touch drag gestures (Phase 11); use buttons only.
  - Use a solid `bg-background` (guarantees AA contrast in all five phases and both modes). Skip heavy `backdrop-blur` on large surfaces (Phase 11 measures cost).
- **Animation:** enter with fade + slide (from the right on desktop, from the bottom on the sheet), 220 ms ease-out, and stagger the direct children by about 30 ms. On station change the old panel leaves immediately (no exit animation, so it never lags behind the camera). Under reduced motion: no animation.
- **Focus:** when the panel opens and `focusPanelOnOpen` is set, focus the `h2` (`tabIndex={-1}`, `preventScroll`), then clear the flag. Otherwise **never** move focus.
- **Bubble vs panel:** export the panel's on-screen rect through a module singleton next to `speechBubbleAnchor` (`panelObstacle` in `robot-pose.ts`, updated by a ResizeObserver and on collapse; `null` when hidden). In `speech-anchor.ts`, keep the bubble out of that rect: on desktop, clamp its right edge to `panel.left - 12`; with the bottom sheet, clamp its bottom to `panel.top - 12`. If the bubble can't fit, place it on the other side of the robot. **No allocations per frame.**
- **Framing check:** take screenshots at 1440 × 900 and 1024 × 768 for every station with the panel open. The pedestal, the robot, and the bubble must be visible and not covered by the panel. If they're covered, adjust `SIDE_SHIFT` / `lookAt` in `stations.ts` **minimally**, show before/after screenshots, and record the change with `/remember`. Don't change anything else in the camera rig.

## Step 5: Asking the guide directly
- **Robot click:** clicking the robot (or the fallback guide) calls `askGuide()` when the mode is `idle`. Add an invisible hit capsule on the robot root (a mesh with `transparent`, `opacity={0}`, `depthWrite={false}`, about the robot's size). Raycasting skinned meshes is unreliable. Verify the capsule actually receives clicks. Set the pointer cursor on hover the same way `src/three/stations/station.tsx` does for pedestals. The canvas element is `aria-hidden`/not focusable, so this is a mouse/touch convenience only.
- **HUD button (the accessible path):** add an **"Ask the guide"** icon button (`MessageCircleQuestionIcon` or similar, `aria-label="Ask the guide where to go"`) to the bottom nav. It's enabled when the mode is `idle` or `asking`; in `asking` it does nothing (or moves focus to the first chip, your choice; document it). The bottom bar must still fit at **320 px**: tighten the label's `min-w` below `sm` if needed and verify there's no overflow.

## Step 6: Deep links and URL sync (`src/components/tour/use-tour-url.ts` + pure `src/components/tour/tour-url.ts`)
- **Pure helpers** (tested): `parseStationParam(search: string, available): StationId | null` (case-insensitive, trimmed, only known **and** available ids) and `buildTourUrl(href: string, station: StationId | null): string` (sets or removes `station`, **keeps every other param** such as `debug`, plus the hash).
- **Hook** (called once in `TourExperience`, client only):
  - On mount, read `window.location.search` (**not** `useSearchParams`). If the station is valid, remember it as `pending`. If the param is present but invalid or unavailable, remove it with `replaceState` once the tour is ready.
  - When `status` leaves `"loading"` and `pending` is set, call `goToStation(pending)`. The greeting wave is interrupted by the walk (the machine already allows `greeting` + `GO_TO`). With a deep link, the welcome question is **skipped**; after the station's lines the visitor gets "what next" as usual.
  - Subscribe to `currentStation` (with `useTourStore.subscribe`, not a re-render) and call `window.history.replaceState(window.history.state, "", buildTourUrl(...))` **only when the URL actually changes**. Keep `history.state` as it is (Next stores its router state there; check the docs note and say what you found).
  - Unsubscribe on unmount. The store `reset()` path must not write `?station` away during unmount.
- **Skip tour:** the HUD link becomes `/classic#<currentStation>` at a station, `/classic` at the overview.
- **Returning:** going to `/projects/[slug]` from the Projects panel and pressing Back returns to `/?station=projects`, and the tour reopens there (the store reset on unmount makes this work; verify it).
- **SEO:** confirm `/` declares a canonical URL of `/` (check `src/app/layout.tsx` / `page.tsx` metadata; if missing, add `alternates: { canonical: "/" }` to `/`'s metadata, a static change) so `?station=` URLs don't compete in search.

## Step 7: Optional voice (`src/components/tour/voice.ts` + `voice-toggle.tsx`)
- `voice.ts` (client, no React): `isVoiceSupported()`; a tiny external store for `voiceEnabled` (`useSyncExternalStore`-friendly), persisted in `localStorage` key `tour-voice` (`"on"`/`"off"`, default **off**; wrap storage access in `try/catch`); `speak(text, { onEnd })`; `cancelSpeech()`.
  - Choose the voice once voices are available (`getVoices()`, else wait for `voiceschanged`). Prefer a voice whose `lang` matches `document.documentElement.lang` (fall back to `en`), and `localService` voices over network ones. Rate 1, pitch 1.
  - **User activation:** if the stored setting is `on` but the page hasn't had a user gesture yet (`navigator.userActivation?.hasBeenActive === false`), wait for the first `pointerdown`/`keydown` before speaking. Don't throw or warn.
- **When it speaks:** when a bubble line or question **starts** (the same moment the live region updates): `cancelSpeech()` and then `speak(text)`. Cancel on line change, leaving `talking`/`asking`, any `GO_TO`, toggling off, the tab hiding, and unmount.
- **Auto-advance with voice on:** advance at `max(autoAdvanceDelay(chars), speechEnd + 600 ms)`, with a **15 s safety cap** in case `end` never fires. With voice off, timing is unchanged.
- **Toggle:** an icon button in the top-right HUD next to `ThemeSwitcher` (`Volume2Icon` / `VolumeXIcon`, `aria-pressed`, `aria-label="Voice narration"`, tooltip "Voice: on/off"). **Not rendered** when unsupported. Turning it on while a line is showing speaks that line right away (the click is the user gesture).
- Screen reader users keep the live region. Voice is a separate, opt-in feature. Note that both talking at once is possible if a screen-reader user turns voice on.

## Step 8: Tests and diagnostics
- **Pure tests** (a throwaway script in the scratchpad, run with `pnpm exec tsx` if available, otherwise `node --experimental-strip-types`; don't add a test framework without asking):
  - `guide-machine`: every Phase 9 transition still holds **except the intended changes**, every new `asking` transition, `ASK`/`DISMISS` ignored elsewhere (same reference), and deep-link style `greeting` + `GO_TO`.
  - `chipsFor`: welcome, home-again (with/without `lastVisited`), middle station, last available station, unavailable stations excluded, all-but-about unavailable.
  - `questionFor`: first-name extraction (single name, extra spaces).
  - `parseStationParam` / `buildTourUrl`: valid, mixed case, unknown, unavailable, empty, other params and hash preserved, removal at the overview.
  - The panel availability helper (shared with `page.tsx`).
- In `?debug` (dev only, from Phase 8/9): also show the guide mode and `selectPanelStation` in the stats corner text. It must be tree-shaken from production.

## Constraints
- **No new dependencies. No migrations.** Don't change the schema, auth, uploads, admin, `src/db/*`, `/classic`, project pages, or the theme architecture (`src/theme/*` is read-only). `TourData` stays unchanged. Panel data flows through `panels` (server-rendered).
- **Allowed edits to earlier files** (keep each minimal and explain it in the report): `guide-machine.ts`, `tour-store.ts`, `use-guide-brain.ts`, `use-head-look.ts`, `speech-anchor.ts`, `robot-pose.ts` (add `panelObstacle`), the robot and fallback components (hit capsule), `speech-bubble.tsx`, `tour-hud.tsx` (Esc, Skip-tour href, Ask button, voice toggle), `tour-experience.tsx` (`panels` prop, panel, URL hook), `page.tsx` (build panels), `stations.ts` (framing only, with evidence), and the root/`/` metadata only for the canonical tag.
- `/` stays **static**. No `searchParams`, `cookies`, or `headers` on `/`, and no `useSearchParams` in the tour.
- Guide lines and questions are **plain text** (React text nodes). Panel rich text goes only through the existing server `Markdown` component.
- Client components never import `@/auth`, `@/db` (types from `@/db/public-types` are OK in server panel files only), or `src/server/*`. `three`/R3F/drei/gsap stay out of `/classic`, `/projects/*`, and `/admin`. `station-panel.tsx`, `voice.ts`, and the chips must not import `three`.
- No allocations or React state updates inside `useFrame`. No positive `useFrame` priorities.
- TypeScript strict, no `any`, named exports (default only where Next requires it).
- Record decisions and gotchas (imp ≥ 4) with `/remember` as you go: the `asking` transitions, the panel approach and layout breakpoints, the `replaceState`/`history.state` finding, the `speechSynthesis` activation behavior, any camera framing tweak, and the `/` payload size change. Don't start Phase 11.

## Definition of done: verify each item and report the results
1. `pnpm run typecheck`, `pnpm run lint`, `pnpm run build` pass. `/` is still **○ (static)** in the build output. `pnpm run db:generate` reports no changes. No new dependencies in `package.json`.
2. **Bundle and payload:** `three`/R3F/drei/gsap are absent from `/classic`, `/projects/[slug]`, and `/admin` initial JS. `react-markdown` is **not** in `/`'s client JS (panels render it on the server). Report `/`'s HTML size (raw and gzip, via `curl` against `next start`) **before and after** this phase. Flag it if gzip grows by more than 60 KB.
3. **Pure tests** (Step 8) pass. Show the output.
4. **Welcome:** first load → wave → bubble asks the welcome question with chips for **available** stations only, plus "Show me around" and the classic-view link. Each chip works. "Show me around" goes to the first available station. Nothing auto-dismisses the question.
5. **What next:** after a station's last line (manual or auto-advance), the bubble switches to "what next" with the correct primary chip (and "Back to overview" at the last available station). "Pick another" expands in place with focus kept. `Esc`: talking → skip (one press), asking → dismiss (one press), then overview (next press). Overview → the robot walks home and asks "Where to next?". Clicking the robot or "Ask the guide" when idle reopens the question.
6. **Panels:** for every station, the panel appears when the camera and robot arrive (not before), with the right content and links, at **320, 768, 1024, and 1440 px**: no horizontal overflow, no overlap with the HUD bars, and the bubble never overlaps the panel. Collapse/expand works. The sheet peeks below 640 px. Station change → the old panel goes away at once. "Case study" → `/projects/[slug]` → Back → the tour reopens at Projects. "Copy email" works and announces "Copied". All external links open in a new tab with `rel="noopener noreferrer"`.
7. **Deep links:** `/?station=projects`, `/?station=SKILLS`, `/?station=nope` (removed once ready), `/?station=<an unavailable station>` (removed), and `/?debug&station=about` (keeps `debug`). The URL follows every move (keys, HUD, chips, pedestal clicks) and returns to `/` at the overview, with no page reload, no extra history entries, and no Next router errors. "Skip tour" points to `/classic#<station>`. `/` has `<link rel="canonical">` to `/`.
8. **Accessibility:** everything works with the keyboard alone (Tab order HUD → bubble chips → panel; visible focus rings). Focus moves to the panel heading **only** after a chip click. A screen reader (NVDA or Narrator) hears the question once, the chip group label, and the panel region name. Reduced motion: no typewriter, no chip or panel animation. Panel and chip contrast is ≥ 4.5:1 in all five phases and both modes (say why: solid `bg-background`/`text-foreground`, accent fills checked).
9. **Voice:** off by default. The toggle is hidden where unsupported. On: lines and questions are spoken and cancelled on every move. Auto-advance waits for speech (15 s cap). The setting persists across reloads, and after a reload it waits for the first gesture without errors. Off: silent at once.
10. **No regressions:** the Phase 9 robot (walk, retarget, head look, greeting, fallback guide with a broken GLB URL), the Phase 8 HUD, keys, theme lerp, and the 20 s fallback, plus `/classic`, project pages, and `/admin`, all unchanged. No new console warnings (React, hydration, three, R3F) besides the known upstream `THREE.Clock` warning. No `useFrame` allocations (code review).

Items 4–10 need a GPU browser. The Phase 9 CDP harness (headless Chrome with swiftshader, see working memory) can drive keys, clicks, and screenshots for many of them. Run what you can. For the rest, give the owner exact steps, and say plainly what you verified and what still needs the owner. **Never describe visuals you didn't see.**

## Finish
Run `/phase finish 10`. That runs **phase-verifier**, then **code-reviewer** (fix critical and important findings), then shows the results to the owner, then consolidates memory. Then commit `feat: phase 10 visitor interaction and content panels` (never `.env.local`). Don't start Phase 11.
