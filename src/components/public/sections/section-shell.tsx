import type { ReactNode } from "react";
import { cn } from "cn";

/** Shared section frame: anchor id, labelled heading, scroll offset for the sticky header. */
export function SectionShell({
  id,
  title,
  eyebrow,
  children,
  className,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn("reveal scroll-mt-24 py-14 sm:py-20", className)}
    >
      <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
        <header className="mb-8 sm:mb-10">
          {eyebrow ? (
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-phase-accent">{eyebrow}</p>
          ) : null}
          <h2 id={`${id}-heading`} className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
        </header>
        {children}
      </div>
    </section>
  );
}

export function ChipList({ items, max, label }: { items: string[]; max?: number; label: string }) {
  if (items.length === 0) return null;
  const shown = max ? items.slice(0, max) : items;
  const extra = items.length - shown.length;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <li key={t} className="rounded-full border bg-card px-2.5 py-1 text-xs font-medium text-card-foreground">
          {t}
        </li>
      ))}
      {extra > 0 ? (
        <li className="rounded-full px-2 py-1 text-xs font-medium text-muted-foreground">
          <span aria-hidden>+{extra}</span>
          <span className="sr-only">and {extra} more</span>
        </li>
      ) : null}
    </ul>
  );
}

export function Monogram({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-phase-accent-soft font-semibold text-phase-accent",
        className,
      )}
    >
      {letters}
    </span>
  );
}

export function ExternalLinkHint() {
  return <span className="sr-only"> (opens in new tab)</span>;
}
