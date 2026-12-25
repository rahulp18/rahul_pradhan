import type { ReactNode } from "react";
import Link from "next/link";

/**
 * The frame every tool result is drawn in: what this is, how much of it there
 * is, the result, and the way to the full version on the written portfolio.
 */
export function ResultFrame({
  label,
  meta,
  more,
  moreLabel,
  children,
}: {
  label: string;
  /** Said after the label, e.g. "3 of 11". */
  meta?: string;
  /** Where the full, written version of this lives. */
  more?: string;
  moreLabel?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={label} className="min-w-0">
      <h2 className="mb-3 flex items-baseline gap-2.5 text-lg">
        <span className="wide">{label}</span>
        {meta ? <span className="text-sm text-muted-foreground">{meta}</span> : null}
      </h2>
      {children}
      {more ? (
        <Link href={more} className="text-link mt-3 inline-block text-[0.9375rem]">
          {moreLabel ?? "Open the full section"}
        </Link>
      ) : null}
    </section>
  );
}

/** Said when a tool ran and found nothing. Quiet, and never an error. */
export function EmptyResult({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-card px-4 py-3">{children}</p>;
}
