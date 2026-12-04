import type { ReactNode } from "react";
import { cn } from "cn";

/**
 * Shared section frame: anchor id, labelled heading, scroll offset for the
 * floating header.
 *
 * The header is a three-part unit - a numbered mono index, a rule, and the
 * accent eyebrow - above a display-scale title. Numbering the sections is what
 * turns a stack of blocks into a document with a spine.
 */
export function SectionShell({
  id,
  title,
  eyebrow,
  index,
  lead,
  children,
  className,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  /** Two-digit section number, e.g. "02". */
  index?: string;
  /** One-line standfirst under the title. */
  lead?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("reveal scroll-mt-28 py-16 sm:py-24", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <header className="mb-10 max-w-3xl sm:mb-14">
          <div className="flex items-center gap-3">
            {index ? <span className="eyebrow text-muted-foreground/70">{index}</span> : null}
            <span aria-hidden className="h-px w-6 bg-border sm:w-10" />
            {eyebrow ? <p className="eyebrow text-phase-accent">{eyebrow}</p> : null}
          </div>
          <h2 id={`${id}-heading`} className="display mt-5 text-3xl text-balance sm:text-5xl">
            {title}
          </h2>
          {lead ? <p className="mt-4 max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">{lead}</p> : null}
          <hr className="rule mt-8" />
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
        <li
          key={t}
          className="rounded-full border border-border/70 bg-card/70 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-phase-accent/40 hover:text-foreground"
        >
          {t}
        </li>
      ))}
      {extra > 0 ? (
        <li className="rounded-full px-2 py-1 text-xs font-medium text-muted-foreground/70">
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
        "grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-phase-accent-soft to-card font-semibold tracking-tight text-phase-accent ring-1 ring-border/80 ring-inset",
        className,
      )}
    >
      {letters}
    </span>
  );
}

/**
 * Framed tile for a company / institution logo. Logos arrive as arbitrary
 * artwork, so the frame (not the image) carries the shape and the padding
 * keeps a square PNG from touching the edges.
 */
export function LogoTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-card to-phase-accent-soft/40 p-1.5 shadow-[var(--elev-1)] ring-1 ring-border/80 ring-inset",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small accent-tinted label, e.g. "Remote", "Current". */
export function AccentBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-phase-accent/25 bg-phase-accent-soft/70 px-2 py-0.5 text-xs font-medium text-phase-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ExternalLinkHint() {
  return <span className="sr-only"> (opens in new tab)</span>;
}
