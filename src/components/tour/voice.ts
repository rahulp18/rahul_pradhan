/** Optional narration with `speechSynthesis` (client only, no React). Off by default; persisted in localStorage. */

const STORAGE_KEY = "tour-voice";
/** If `end` never fires (a known browser quirk for long utterances), stop waiting after this long. */
export const SPEECH_SAFETY_CAP_MS = 15000;

type Listener = () => void;
const listeners = new Set<Listener>();

let enabled: boolean | null = null;
let voice: SpeechSynthesisVoice | null = null;
let voicesBound = false;
let activated = false;
let queued: { text: string; onEnd?: () => void } | null = null;
let generation = 0;

export function isVoiceSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function getVoiceEnabled(): boolean {
  if (enabled === null) enabled = typeof window === "undefined" ? false : readStored();
  return enabled;
}

export const getVoiceEnabledServer = (): boolean => false;

export function subscribeVoice(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setVoiceEnabled(value: boolean): void {
  enabled = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "on" : "off");
  } catch {
    // Storage blocked: the setting just won't persist.
  }
  if (!value) cancelSpeech();
  listeners.forEach((l) => l());
}

function pickVoice(): void {
  if (!isVoiceSupported()) return;
  const list = window.speechSynthesis.getVoices();
  if (list.length === 0) return;
  const lang = (document.documentElement.lang || "en").toLowerCase();
  const base = lang.split("-")[0] ?? "en";
  const score = (v: SpeechSynthesisVoice) => {
    const l = v.lang.toLowerCase();
    return (l === lang ? 4 : l.startsWith(base) ? 2 : l.startsWith("en") ? 1 : 0) + (v.localService ? 1 : 0) * 0.5;
  };
  voice = [...list].sort((a, b) => score(b) - score(a))[0] ?? null;
}

function bindVoices(): void {
  if (voicesBound || !isVoiceSupported()) return;
  voicesBound = true;
  pickVoice();
  window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
}

function hasActivation(): boolean {
  if (activated) return true;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (!ua || ua.hasBeenActive) return true;
  return false;
}

function waitForGesture(): void {
  const go = () => {
    window.removeEventListener("pointerdown", go, true);
    window.removeEventListener("keydown", go, true);
    activated = true;
    const q = queued;
    queued = null;
    if (q && getVoiceEnabled()) speak(q.text, { onEnd: q.onEnd });
  };
  window.addEventListener("pointerdown", go, true);
  window.addEventListener("keydown", go, true);
}

let gestureArmed = false;

/**
 * Outcome of a `speak()` call, so callers can tell "it is talking, wait for `onEnd`" from
 * "nothing will be spoken, do not wait". Waiting on a call that never speaks burns the full
 * safety cap per line (Chrome queues `speak()` until the page has a user activation).
 */
export type SpeakResult = "speaking" | "queued" | "unsupported";

/** Speaks `text` (cancelling anything in flight). Does nothing when voice is off or unsupported. */
export function speak(text: string, opts: { onEnd?: () => void } = {}): SpeakResult {
  if (!isVoiceSupported() || !getVoiceEnabled() || !text) return "unsupported";
  bindVoices();
  const synth = window.speechSynthesis;
  if (!hasActivation()) {
    queued = { text, onEnd: opts.onEnd };
    if (!gestureArmed) {
      gestureArmed = true;
      waitForGesture();
    }
    return "queued";
  }
  gestureArmed = false;
  synth.cancel();
  const id = ++generation;
  const u = new SpeechSynthesisUtterance(text);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = 1;
  u.pitch = 1;
  let ended = false;
  const done = () => {
    if (ended || id !== generation) return;
    ended = true;
    opts.onEnd?.();
  };
  u.onend = done;
  u.onerror = done;
  try {
    synth.speak(u);
  } catch {
    done();
    return "unsupported";
  }
  return "speaking";
}

export function cancelSpeech(): void {
  queued = null;
  generation++;
  if (isVoiceSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
