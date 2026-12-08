"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
 *
 * The highlight is a single pill that *slides* between links rather than one
 * background per link switching on. The eye tracks a moving object and merely
 * notices a blinking one, so travel is what makes the nav read as a continuous
 * position indicator instead of six independent lamps. It is measured rather
 * than styled because the links are text and so each one is a different width.
 */
export function PrimaryNav({ items }: { items: NavItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const ids = items.map((i) => i.href.split("#")[1]).filter((id): id is string => Boolean(id));
    const targets = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    // On the project pages the nav points at /#…, so nothing matches here.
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

  /** Park the pill over the active link. Offsets are relative to the list. */
  const place = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const current = list.querySelector<HTMLElement>("[data-active='true']");
    if (!current) {
      setReady(false);
      return;
    }
    list.style.setProperty("--nav-x", `${current.offsetLeft}px`);
    list.style.setProperty("--nav-w", `${current.offsetWidth}px`);
    setReady(true);
  }, []);

  useEffect(() => {
    place();
  }, [place, active, items]);

  /*
   * `data-nav-settled` arms the transition one frame after the pill is first
   * placed. Without it the pill's debut animates: --nav-x goes from its 0px
   * default to the measured offset in the same commit that fades it in, so it
   * would appear to fly in from the left edge of the nav. Travel should mean
   * "the active section changed", and on arrival nothing has changed yet.
   */
  useEffect(() => {
    const list = listRef.current;
    if (!list || !ready || list.hasAttribute("data-nav-settled")) return;
    const frame = requestAnimationFrame(() => list.setAttribute("data-nav-settled", ""));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    // Re-measure on reflow: a font swap or a window resize changes every link
    // width, and a pill measured against the old metrics sits visibly off.
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => ro.disconnect();
  }, [place]);

  return (
    <nav aria-label="Primary" className="hidden md:block">
      <ul ref={listRef} data-nav-ready={ready ? "" : undefined} className="relative flex items-center gap-0.5">
        <span aria-hidden className="nav-indicator" />
        {items.map((i) => {
          const isActive = active !== null && i.href.endsWith(`#${active}`);
          return (
            <li key={i.href}>
              <a
                href={i.href}
                data-active={isActive ? "true" : undefined}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative inline-flex min-h-9 items-center rounded-full px-3.5 text-sm transition-colors duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {i.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
