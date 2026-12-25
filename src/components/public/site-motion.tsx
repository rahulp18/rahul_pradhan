"use client";

import { useEffect } from "react";

/**
 * The page's one motion runtime. It renders nothing.
 *
 * Two jobs: mark `.reveal` elements the first time they are seen, and tell the
 * header when content has scrolled beneath it. Both are published as
 * attributes, so the styling stays in `globals.css` and every surface on the
 * page stays a server component.
 *
 * `.reveal` elements are collected once, on mount. Do not put the class on
 * anything that mounts later: it would stay hidden.
 */
export function SiteMotion() {
  useEffect(() => {
    const root = document.documentElement;
    // Tells the <head> failsafe the runtime arrived, so it leaves `js-motion`
    // in place. Must happen before anything below can throw.
    root.setAttribute("data-motion-ready", "");

    // Reveal once and stop watching: re-animating something a reader scrolls
    // back up to is irritating.
    const targets = document.querySelectorAll<HTMLElement>(".reveal");
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") {
      for (const el of targets) el.dataset.revealed = "";
    } else {
      observer = new IntersectionObserver(
        (entries, obs) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            (entry.target as HTMLElement).dataset.revealed = "";
            obs.unobserve(entry.target);
          }
        },
        // Threshold 0 with a shrunk bottom edge, not a ratio: an element taller
        // than the viewport can never reach a ratio, and would stay hidden.
        { rootMargin: "0px 0px -15% 0px", threshold: 0 },
      );
      for (const el of targets) observer.observe(el);
    }

    // Two thresholds, so the header cannot flutter on a scroll resting at one.
    let frame = 0;
    let scrolled = false;
    const read = () => {
      frame = 0;
      const y = window.scrollY;
      if (!scrolled && y > 24) {
        scrolled = true;
        root.setAttribute("data-scrolled", "");
      } else if (scrolled && y < 8) {
        scrolled = false;
        root.removeAttribute("data-scrolled");
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      root.removeAttribute("data-scrolled");
      root.removeAttribute("data-motion-ready");
    };
  }, []);

  return null;
}
