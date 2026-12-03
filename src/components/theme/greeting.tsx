"use client";

import { useSyncExternalStore } from "react";
import { getTimePhase, greetingFor } from "@/theme/phases";
import { useIsClient } from "@/theme/theme-provider";

function getTimeZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

function subscribeMinute(onChange: () => void): () => void {
  const id = window.setInterval(onChange, 30_000);
  return () => window.clearInterval(id);
}

/** Local "HH:mm" (string snapshot, so it only re-renders when the minute changes). */
function useLocalTime(): string {
  return useSyncExternalStore(
    subscribeMinute,
    () => new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
    () => "",
  );
}

/** Greeting for the real local time (not a pinned theme phase). */
function useClockGreeting(): string {
  return useSyncExternalStore(
    subscribeMinute,
    () => greetingFor(getTimePhase(new Date())),
    () => "",
  );
}

/** "Good evening from Asia/Kolkata", client-only, with a same-height placeholder on the server. */
export function Greeting() {
  const isClient = useIsClient();
  const greeting = useClockGreeting();
  const time = useLocalTime();

  if (!isClient) {
    return (
      <p aria-hidden className="h-5 w-64 animate-pulse rounded-md bg-muted" />
    );
  }

  const timeZone = getTimeZone();
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-medium text-foreground">{greeting}</span>
      {timeZone ? (
        <>
          {" "}from <span className="font-medium text-phase-accent">{timeZone}</span>
        </>
      ) : null}
      {time ? <span className="tabular-nums"> · {time}</span> : null}
    </p>
  );
}
