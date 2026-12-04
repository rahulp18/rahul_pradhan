"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import type { NavItem } from "./mobile-nav";

/**
 * Desktop nav with a scroll-spy pill.
 *
 * Small leaf client component: it only reads section positions, so the page
 * itself stays a server component. The links render and work with no JS - the
 * observer adds the active highlight on top.
 *
 * The root margin deliberately biases towards the upper third of the viewport:
 * the "current" section is the one you are reading, not the one just entering
 * from the bottom.
 */
export function PrimaryNav({ items }: { items: NavItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const ids = items.map((i) => i.href.split("#")[1]).filter((id): id is string => Boolean(id));
    const targets = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    // On the project pages the nav points at /classic#…, so nothing matches here.
    if (targets.length === 0) return;

    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let best: string | null = null;
        let bestRatio = 0;
        for (const id of ids) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = id;
          }
        }
        if (best) setActive(best);
      },
      { rootMargin: "-12% 0px -55% 0px", threshold: [0, 0.15, 0.4, 0.75, 1] },
    );
    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="Primary" className="hidden md:block">
      <ul className="flex items-center gap-0.5">
        {items.map((i) => {
          const isActive = active !== null && i.href.endsWith(`#${active}`);
          return (
            <li key={i.href}>
              <a
                href={i.href}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative inline-flex min-h-9 items-center rounded-full px-3.5 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive ? (
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-full bg-phase-accent-soft ring-1 ring-phase-accent/20 ring-inset"
                  />
                ) : null}
                {i.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
