# Working Memory (short-term)

New observations go here first. Format and rules: [README.md](README.md) §2–§4.
Consolidated by `/consolidate` (memory-keeper agent). Soft limit 20, hard limit 30 entries.

<!-- entries below this line -->
- [imp:4|seen:1|last:P5|date:2026-12-03|type:todo] Verify: owner to run Phase 5 browser checks (phase-verifier items 5-8: read-your-own-writes, upload invalidation, manual refresh, dev freshness). Also still unconfirmed: delete-from-`[id]` 404 flash (P3, see procedural).
- [imp:4|seen:1|last:P6|date:2026-12-03|type:decision] Theme = first-party module `src/theme/` (Option B), not next-themes: external store + inline `<head>` script + provider; hook is `usePortfolioTheme`. Sonner now reads the store's mode. `next-themes` is now unused: removal needs owner approval. Why: next-themes can't compute the time-of-day phase and would need a second synced system.
- [imp:4|seen:1|last:P6|date:2026-12-03|type:contract] Theme semantics: `auto` = clock phase + its mode; `light`/`dark` force mode but phase follows the clock; a pinned phase pins phase+mode (dawn/morning/afternoon light, evening/night dark). Admin (`data-scope="admin"`) ignores phase accents (follows light/dark only). Boundary table lives only in `PHASE_START_HOURS`; the inline script is generated from it.
- [imp:4|seen:1|last:P6|date:2026-12-03|type:gotcha] Theme under cacheComponents: plain `<script dangerouslySetInnerHTML>` in server-layout `<head>` + `suppressHydrationWarning` on `<html>` works with static `/`. Dev Strict Mode can reset `<html>` attrs, so the provider's `refresh()` always re-applies them in a layout effect. Transition rules go in `@layer base` under `html.theme-ready` so Tailwind utilities still win.
