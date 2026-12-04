import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

export const panelLink =
  "font-medium text-foreground underline decoration-border underline-offset-4 hover:text-phase-accent hover:decoration-phase-accent focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

export const panelButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50";

/** Direct children get a staggered enter animation from the StationPanel shell (`[data-panel-body] > * > *`). */
export function PanelStack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-6", className)}>{children}</div>;
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-sm font-semibold tracking-tight text-foreground">{children}</h3>;
}

/** Every panel ends with this. */
export function ClassicLink({ section }: { section: string }) {
  return (
    <p className="border-t pt-4">
      <Link
        href={`/classic#${section}`}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground outline-none transition hover:text-foreground focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Open in classic view
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </p>
  );
}
