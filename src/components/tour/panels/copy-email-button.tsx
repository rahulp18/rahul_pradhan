"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";

const noop = () => () => {};
const hasClipboard = () => typeof navigator !== "undefined" && Boolean(navigator.clipboard?.writeText);

/** Copies the email to the clipboard. Hidden when the Clipboard API is missing. */
export function CopyEmailButton({ email }: { email: string }) {
  const supported = useSyncExternalStore(noop, hasClipboard, () => false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  if (!supported) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(email).then(
            () => setCopied(true),
            () => setCopied(false),
          );
        }}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-medium outline-none transition hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {copied ? <CheckIcon className="size-4" aria-hidden /> : <CopyIcon className="size-4" aria-hidden />}
        {copied ? "Copied" : "Copy email"}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Email copied to clipboard" : ""}
      </span>
    </>
  );
}
