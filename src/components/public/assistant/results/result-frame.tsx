import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { cn } from "cn";

/**
 * The frame every tool result is drawn in.
 *
 * It repeats the instrument strip the written portfolio uses above each
 * section - mono eyebrow, hairline, right-aligned readout - so an answer
 * assembled by the assistant reads as part of the same document rather than
 * as a widget bolted onto it. That continuity is most of what separates this
 * from a chat window with JSON in it.
 */
export function ResultFrame({
  label,
  meta,
  more,
  moreLabel,
  children,
  className,
}: {
  /** Mono eyebrow, e.g. "Projects". */
  label: string;
  /** Right-aligned readout, e.g. "3 of 11". Decorative. */
  meta?: string;
  /** Where the full, written version of this lives. */
  more?: string;
  moreLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={label} className={cn("min-w-0", className)}>
      <header className="mb-3 flex items-center gap-3">
        <span className="eyebrow text-phase-accent">{label}</span>
        <span aria-hidden className="h-px flex-1 bg-border/70" />
        {meta ? (
          <span aria-hidden className="mono-data text-[0.6875rem] text-muted-foreground/70">
            {meta}
          </span>
        ) : null}
      </header>

      {children}

      {more ? (
        <Link
          href={more}
          className="mono-data mt-3 inline-flex items-center gap-1.5 rounded-sm text-[0.6875rem] tracking-wide text-muted-foreground uppercase transition-colors hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {moreLabel ?? "Open the full section"}
          <ArrowRightIcon className="size-3" aria-hidden />
        </Link>
      ) : null}
    </section>
  );
}

/** Said when a tool ran and found nothing. Quiet, and never an error. */
export function EmptyResult({ children }: { children: ReactNode }) {
  return (
    <p className="panel px-4 py-3 text-sm text-muted-foreground">{children}</p>
  );
}

/**
 * Five segments, as many filled as the owner rated the skill.
 *
 * A number out of five means nothing on its own; a meter is read at a glance
 * and compared against the one beside it without being read at all.
 */
export function LevelMeter({ level, label }: { level: number; label: string }) {
  const filled = Math.max(0, Math.min(5, Math.round(level)));
  return (
    <span
      className="inline-flex items-center gap-[2px]"
      role="img"
      aria-label={`${label}: ${filled} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          aria-hidden
          className={cn(
            "h-2.5 w-[3px] rounded-full transition-colors",
            step <= filled ? "bg-phase-accent" : "bg-border",
          )}
        />
      ))}
    </span>
  );
}
