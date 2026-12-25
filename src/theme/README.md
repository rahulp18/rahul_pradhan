# Theme system

Look of the public site = **time of day on the visitor's device**, overridable by a saved choice.

## Model
- **Preference** (`ThemePreference`): `auto | light | dark | dawn | morning | afternoon | evening | night`, stored raw in `localStorage["portfolio-theme"]`.
- **Phase** (`dawn…night`): picks a whole palette, not just an accent (`--phase-*` tokens, `data-phase` on `<html>`).
- **Mode** (`light | dark`): which of the phase's two palettes applies (`.dark` on `<html>`, so shadcn's `dark:` variant keeps working).
- `resolveTheme(pref, now)`: `auto` = clock phase + its base mode; `light`/`dark` force the mode but the phase still follows the clock; a phase pins both phase and its mode (dawn/morning/afternoon = light, evening/night = dark).

## Palette
Ten palettes live in `src/app/globals.css`: five phases, each in light and dark. Every one defines the same eight tokens.

| Token | Role |
|---|---|
| `--phase-bg`, `--phase-lift` | the page, and the one raised surface (`bg-card`) |
| `--phase-ink`, `--phase-quiet` | text, and secondary text |
| `--phase-accent` + `-foreground` | **projects**, everywhere: map labels, plates, the closing block |
| `--phase-second` + `-foreground` | **jobs**, everywhere: map labels, career bars, the "Current" tag |

The two accents carry meaning, so never use one as decoration for something else. Text pairs are at 4.5:1 or better; re-check them when a value changes.

The shared tokens (`--background`, `--foreground`, `--card`…) are mapped to the palette on `:root:has([data-scope="public"])`. Mapping them on `<html>` is what lets menus and dialogs, which render into `<body>`, match the page. A public page without `data-scope="public"` falls back to the neutral admin look.

`theme-switcher.tsx` (menu swatches) and `src/lib/og-card.tsx` (share card, hex) repeat a few of these values. Update them together.

## Files
- `phases.ts`: pure logic + the single boundary table (`PHASE_START_HOURS`). No React/DOM.
- `scene.ts`: `SCENE_CONFIG` / `getSceneConfig(phase)`, plain data for the 3D scene.
- `store.ts`: external store (`subscribe`, `getSnapshot`, `getServerSnapshot`, `setPreference`, `refresh`, `applyTheme`); cross-tab via the `storage` event; all storage access is try/catch.
- `no-flash-script.ts`: ES5 IIFE string generated from the same constants; inlined in `<head>` in `app/layout.tsx`.
- `theme-provider.tsx`: re-checks the clock on mount, every 5 min, on `focus` and `visibilitychange`; adds `html.theme-ready` after first paint (enables color transitions). Exposes `usePortfolioTheme()`.

## Adding a phase
Add it to `PHASES`, `PHASE_START_HOURS`, `PHASE_MODE`, `PHASE_LABELS`, `GREETINGS` (phases.ts), `SCENE_CONFIG` (scene.ts, type-checked for exhaustiveness), the two CSS blocks per phase in `globals.css`, and the icon and swatch in `theme-switcher.tsx`.

## Phase 8 (3D)
Read `getSceneConfig(phase)`. Outside React (render loop) use `store.subscribe(cb)` + `store.getSnapshot()`; inside React use `usePortfolioTheme()`. `bloomIntensity` is for Phase 11.

## No-flash contract
The script runs synchronously in `<head>`, before paint: it sets `data-phase`, toggles `.dark`, sets `color-scheme`; on any error it falls back to `afternoon`/light. The server markup defaults to `data-phase="afternoon"` and `<html suppressHydrationWarning>`. Never read the clock/cookies on the server for theming (pages are cached). In dev, React Strict Mode may reset `<html>` attributes; the provider's `refresh()` re-applies them.

The admin (`data-scope="admin"`) follows light/dark only and ignores the phase palettes.
