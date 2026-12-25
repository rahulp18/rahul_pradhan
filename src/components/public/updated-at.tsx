"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Formats the date with the visitor's locale (client only, no hydration mismatch). */
export function UpdatedAt({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () =>
      new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" }),
    () => iso.slice(0, 10),
  );
  return (
    <time dateTime={iso} suppressHydrationWarning>
      Updated {text}
    </time>
  );
}
