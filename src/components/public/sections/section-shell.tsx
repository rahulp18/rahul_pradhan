import type { ReactNode } from "react";
import { cn } from "cn";

/** Shared section frame: anchor id, labelled heading, optional standfirst. */
export function SectionShell({
  id,
  title,
  lead,
  children,
  className,
}: {
  id: string;
  title: string;
  /** Said under the title only when the section needs explaining. */
  lead?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={cn("py-16 sm:py-24 print:py-6", className)}>
      <div className="page-width">
        <h2 id={`${id}-heading`} className="display text-[clamp(2.25rem,5vw,4rem)]">
          {title}
        </h2>
        {lead ? <p className="mt-4 max-w-[58ch] text-lg text-muted-foreground">{lead}</p> : null}
        <div className="mt-10 sm:mt-14">{children}</div>
      </div>
    </section>
  );
}

/** What something was built with, as a plain sentence fragment rather than a row of chips. */
export function TechLine({ names, className }: { names: string[]; className?: string }) {
  if (names.length === 0) return null;
  return (
    <p className={cn("text-[0.9375rem]/6 text-muted-foreground", className)}>
      <span className="sr-only">Built with </span>
      {names.join(", ")}
    </p>
  );
}

/**
 * Framed tile for a company or institution logo. Logos arrive as arbitrary
 * artwork, so the frame carries the shape and the padding keeps a square PNG
 * from touching the edges.
 */
export function LogoTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-md border bg-card p-1.5",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A small filled label, e.g. "Featured" or "Current". `job` wears the colour jobs have on the map. */
export function Tag({ kind = "project", children }: { kind?: "project" | "job"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center px-2 py-0.5 text-xs font-bold [print-color-adjust:exact]",
        kind === "project"
          ? "rounded-[4px] bg-phase-accent text-phase-accent-foreground"
          : "rounded-full bg-phase-second px-2.5 text-phase-second-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function ExternalLinkHint() {
  return <span className="sr-only"> (opens in new tab)</span>;
}
