"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Formats an ISO timestamp with the visitor's locale (client only, no hydration mismatch). */
export function UpdatedAt({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Date(iso).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "medium",
      }),
    () => iso,
  );
  return (
    <time dateTime={iso} suppressHydrationWarning>
      Updated {text}
    </time>
  );
}
