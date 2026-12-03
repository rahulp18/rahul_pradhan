/**
 * Pure theme logic: no React, no DOM, no Next imports (unit-testable, and the
 * no-flash inline script is generated from the same constants below).
 */

export const PHASES = ["dawn", "morning", "afternoon", "evening", "night"] as const;
export type Phase = (typeof PHASES)[number];

export type Mode = "light" | "dark";
export type ThemePreference = "auto" | Mode | Phase;

/**
 * Single source of truth for the clock boundaries: a phase starts at `from`
 * (local hour, 0-23) and lasts until the next entry. Ascending by hour.
 * Hours before the first entry (00:00-04:59) belong to `NIGHT_WRAP_PHASE`.
 */
export const PHASE_START_HOURS: ReadonlyArray<readonly [Phase, number]> = [
  ["dawn", 5],
  ["morning", 8],
  ["afternoon", 12],
  ["evening", 17],
  ["night", 21],
];
export const NIGHT_WRAP_PHASE: Phase = "night";

/** Base light/dark mode of each phase. */
export const PHASE_MODE: Record<Phase, Mode> = {
  dawn: "light",
  morning: "light",
  afternoon: "light",
  evening: "dark",
  night: "dark",
};

/** localStorage key holding the raw `ThemePreference` string. */
export const THEME_STORAGE_KEY = "portfolio-theme";

export const DEFAULT_PHASE: Phase = "afternoon";
export const DEFAULT_MODE: Mode = PHASE_MODE[DEFAULT_PHASE];

export function phaseForHour(hour: number): Phase {
  let phase: Phase = NIGHT_WRAP_PHASE;
  for (const [name, from] of PHASE_START_HOURS) {
    if (hour >= from) phase = name;
  }
  return phase;
}

/** Phase for the visitor's *local* hour. */
export function getTimePhase(date: Date = new Date()): Phase {
  return phaseForHour(date.getHours());
}

export function isPhase(value: unknown): value is Phase {
  return typeof value === "string" && (PHASES as readonly string[]).includes(value);
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "auto" || value === "light" || value === "dark" || isPhase(value);
}

/**
 * Semantics (keep in sync with the inline script):
 * - `auto`: phase follows the clock, mode is that phase's base mode.
 * - `light` / `dark`: the mode is forced; the phase still follows the clock
 *   (so the accent stays time-aware).
 * - a specific phase: pins both the phase and its base mode.
 */
export function resolveTheme(
  pref: ThemePreference,
  now: Date,
): { phase: Phase; mode: Mode } {
  if (isPhase(pref)) return { phase: pref, mode: PHASE_MODE[pref] };
  const phase = getTimePhase(now);
  if (pref === "light" || pref === "dark") return { phase, mode: pref };
  return { phase, mode: PHASE_MODE[phase] };
}

/** `icon` is a lucide icon *name* (resolved to a component in the UI layer). */
export const PHASE_LABELS: Record<Phase, { label: string; icon: string }> = {
  dawn: { label: "Dawn", icon: "Sunrise" },
  morning: { label: "Morning", icon: "Sun" },
  afternoon: { label: "Afternoon", icon: "CloudSun" },
  evening: { label: "Evening", icon: "Sunset" },
  night: { label: "Night", icon: "Moon" },
};

const GREETINGS: Record<Phase, string> = {
  dawn: "Good morning",
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  // "Good night" reads as a farewell at 21:00, so keep it welcoming.
  night: "Hello",
};

export function greetingFor(phase: Phase): string {
  return GREETINGS[phase];
}
