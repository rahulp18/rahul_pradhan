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

/**
 * Platforms expose wildly different voice lists, and `en-IN` alone does not say whether a voice is
 * a woman's, so we match on name too. These are the Indian-English voices shipped by Windows,
 * macOS/iOS, Android and Chrome.
 */
const FEMALE_NAME = /\b(heera|neerja|kavya|aditi|ananya|veena|swara|raveena|priya|shruti|isha|sangeeta|lekha|asha|pooja|female|woman)\b/;
const MALE_NAME = /\b(ravi|prabhat|rishi|hemant|madhur|male|man)\b/;
/** Some platforms only mark the locale in the voice name ("Google English (India)", "Hindi"). */
const INDIAN_NAME = /(india|indian|hindi|हिन्दी)/;

/**
 * Higher is better; negative means "never use this one". A known man's voice is ranked below every
 * other English voice (the guide is written as a woman), then Indian locale, then a woman's name.
 */
function scoreVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase().replace("_", "-");
  const name = v.name.toLowerCase();
  const indian = lang.endsWith("-in") || INDIAN_NAME.test(name);
  let locale: number;
  if (lang.startsWith("en") && indian) locale = 3;
  else if (indian) locale = 2; // hi-IN and friends: still an Indian accent reading English
  else if (lang.startsWith("en")) locale = 1;
  else return -1; // a non-English voice would mangle the script
  const female = FEMALE_NAME.test(name);
  const male = !female && MALE_NAME.test(name);
  const quality = (name.includes("natural") || name.includes("neural") ? 2 : 0) + (v.localService ? 1 : 0);
  return (male ? 0 : 1000) + locale * 10 + (female ? 5 : 0) + quality;
}

function pickVoice(): void {
  if (!isVoiceSupported()) return;
  const list = window.speechSynthesis.getVoices();
  if (list.length === 0) return;
  const best = [...list]
    .map((v) => ({ v, s: scoreVoice(v) }))
    .sort((a, b) => b.s - a.s)
    .find((c) => c.s >= 0);
  voice = best?.v ?? null;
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
  if (voice) u.voice = voice;
  // Even without a matching voice installed, the Indian locale nudges pronunciation and prosody.
  u.lang = voice?.lang ?? "en-IN";
  u.rate = 0.98;
  u.pitch = 1.08; // a touch brighter, so a neutral voice still reads as the guide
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
