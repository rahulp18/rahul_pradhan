"use client";

import { useSyncExternalStore } from "react";
import { Volume2Icon, VolumeXIcon } from "lucide-react";
import {
  getVoiceEnabled,
  getVoiceEnabledServer,
  isVoiceSupported,
  setVoiceEnabled,
  subscribeVoice,
} from "./voice";

const noop = () => () => {};

/** Opt-in narration switch. Not rendered where `speechSynthesis` is unavailable (and never on the server). */
export function VoiceToggle() {
  const supported = useSyncExternalStore(noop, isVoiceSupported, () => false);
  const on = useSyncExternalStore(subscribeVoice, getVoiceEnabled, getVoiceEnabledServer);
  if (!supported) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Voice narration"
      title={`Voice: ${on ? "on" : "off"}`}
      onClick={() => setVoiceEnabled(!on)}
      className="inline-flex size-11 items-center justify-center rounded-full border bg-background/85 shadow-md backdrop-blur-md outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {on ? <Volume2Icon className="size-4" aria-hidden /> : <VolumeXIcon className="size-4" aria-hidden />}
    </button>
  );
}
