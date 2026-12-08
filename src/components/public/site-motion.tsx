"use client";

import { useEffect } from "react";

/**
 * The page's one motion runtime.
 *
 * Three jobs, one mounted leaf component, zero dependencies: mark elements
 * revealed as they enter the viewport, publish scroll position to CSS, and
 * track the pointer across cards. All three are driven through attributes and
 * custom properties, so the styling stays in `globals.css` and every surface
 * on the page stays a server component - this renders nothing.
 *
 * Why one component rather than three: each of these wants a rAF-throttled
 * listener on the same document, and three independent ones would wake the
 * main thread three times a frame to do work that fits in one pass.
 */
export function SiteMotion() {
  useEffect(() => {
    const root = document.documentElement;
    // Tells the <head> failsafe the runtime arrived, so it leaves `js-motion`
    // in place. Must happen before anything below can throw.
    root.setAttribute("data-motion-ready", "");

    const cleanups: Array<() => void> = [];

    /* ---------------------------------------------------------------- reveal
     * Reveal once and stop watching. A reader scrolling back up is re-reading,
     * and re-animating what they already saw is the single most irritating
     * thing a scroll animation can do.
     */
    const revealTargets = document.querySelectorAll<HTMLElement>(".reveal, .reveal-item");
    if (typeof IntersectionObserver === "undefined") {
      for (const el of revealTargets) el.dataset.revealed = "";
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            (entry.target as HTMLElement).dataset.revealed = "";
            obs.unobserve(entry.target);
          }
        },
        // Threshold 0 with a shrunk bottom edge, not a ratio: a card taller
        // than the viewport can never reach a ratio like 0.1, and would sit
        // hidden forever.
        { rootMargin: "0px 0px -10% 0px", threshold: 0 },
      );
      for (const el of revealTargets) observer.observe(el);
      cleanups.push(() => observer.disconnect());
    }

    /* ---------------------------------------------------------- scroll chrome
     * One value (`--scroll-progress`) and one attribute (`data-scrolled`).
     * The thresholds differ by design: crossing at a single point would make
     * the header flutter when a reader rests a scroll right on the boundary.
     */
    let scrollFrame = 0;
    let scrolled = false;
    const readScroll = () => {
      scrollFrame = 0;
      const max = root.scrollHeight - root.clientHeight;
      const y = window.scrollY;
      root.style.setProperty("--scroll-progress", max > 8 ? String(Math.min(1, Math.max(0, y / max))) : "0");
      if (!scrolled && y > 28) {
        scrolled = true;
        root.setAttribute("data-scrolled", "");
      } else if (scrolled && y < 8) {
        scrolled = false;
        root.removeAttribute("data-scrolled");
      }
    };
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(readScroll);
    };
    readScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      root.removeAttribute("data-scrolled");
      root.style.removeProperty("--scroll-progress");
    });

    /* ----------------------------------------------------------- pointer glow
     * Delegated: one listener for the whole page instead of a handler per
     * card. Coarse pointers are excluded - on a touch screen there is no
     * hover state to light up, and the listener would only cost battery.
     */
    const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)");
    if (fine?.matches) {
      let lit: HTMLElement | null = null;
      let pointerFrame = 0;
      let pending: { x: number; y: number; target: Element | null } | null = null;

      const clear = () => {
        lit?.style.removeProperty("--px");
        lit?.style.removeProperty("--py");
        lit = null;
      };
      const applyGlow = () => {
        pointerFrame = 0;
        const next = pending;
        pending = null;
        if (!next) return;
        const card = next.target instanceof Element ? next.target.closest<HTMLElement>(".lift") : null;
        if (card !== lit) clear();
        if (!card) return;
        lit = card;
        const rect = card.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        card.style.setProperty("--px", `${((next.x - rect.left) / rect.width) * 100}%`);
        card.style.setProperty("--py", `${((next.y - rect.top) / rect.height) * 100}%`);
      };
      const onPointerMove = (event: PointerEvent) => {
        pending = { x: event.clientX, y: event.clientY, target: event.target as Element | null };
        if (pointerFrame) return;
        pointerFrame = requestAnimationFrame(applyGlow);
      };

      document.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerleave", clear);
      cleanups.push(() => {
        document.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerleave", clear);
        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        clear();
      });
    }

    return () => {
      for (const fn of cleanups) fn();
      root.removeAttribute("data-motion-ready");
    };
  }, []);

  return null;
}
