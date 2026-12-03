/**
 * Client theme store (plain external store). Safe to import from client
 * code only for its functions; nothing runs at import time.
 */
import {
  DEFAULT_MODE,
  DEFAULT_PHASE,
  THEME_STORAGE_KEY,
  isThemePreference,
  resolveTheme,
  type Mode,
  type Phase,
  type ThemePreference,
} from "./phases";

export { THEME_STORAGE_KEY };

export type ThemeState = {
  preference: ThemePreference;
  phase: Phase;
  mode: Mode;
};

/** Constant snapshot for the SSR / hydration pass. */
const SERVER_STATE: ThemeState = {
  preference: "auto",
  phase: DEFAULT_PHASE,
  mode: DEFAULT_MODE,
};

let state: ThemeState | null = null;
const listeners = new Set<() => void>();
let storageListening = false;

function readStoredPreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(raw) ? raw : "auto";
  } catch {
    return "auto";
  }
}

function writeStoredPreference(pref: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Private mode / blocked storage: keep working in memory.
  }
}

function compute(preference: ThemePreference): ThemeState {
  return { preference, ...resolveTheme(preference, new Date()) };
}

function sameState(a: ThemeState, b: ThemeState): boolean {
  return a.preference === b.preference && a.phase === b.phase && a.mode === b.mode;
}

function current(): ThemeState {
  if (state === null) state = compute(readStoredPreference());
  return state;
}

/** Writes the theme onto `<html>`; the shadcn `.dark` variant keeps working. */
export function applyTheme(phase: Phase, mode: Mode): void {
  const root = document.documentElement;
  root.dataset.phase = phase;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

function update(next: ThemeState): void {
  const changed = !sameState(current(), next);
  if (changed) state = next;
  applyTheme(next.phase, next.mode);
  if (changed) listeners.forEach((l) => l());
}

function onStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
  update(compute(readStoredPreference()));
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!storageListening) {
    window.addEventListener("storage", onStorage);
    storageListening = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListening) {
      window.removeEventListener("storage", onStorage);
      storageListening = false;
    }
  };
}

export function getSnapshot(): ThemeState {
  return current();
}

export function getServerSnapshot(): ThemeState {
  return SERVER_STATE;
}

export function setPreference(pref: ThemePreference): void {
  const next: ThemePreference = isThemePreference(pref) ? pref : "auto";
  writeStoredPreference(next);
  update(compute(next));
}

/** Recompute from the clock; re-applies the DOM (also repairs dev Strict Mode resets). */
export function refresh(): void {
  update(compute(current().preference));
}
