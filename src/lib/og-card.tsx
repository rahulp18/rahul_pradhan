import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

/**
 * Shared frame for the social share cards.
 *
 * The share card is the most-seen surface a portfolio has - most people meet
 * it before they ever meet the page - so it carries the same identity as
 * `/classic`: ink-navy field, an accent light pool, and corner registration
 * marks.
 *
 * Colours are the site's own dark-mode tokens converted out of OKLCH,
 * because Satori cannot parse `oklch()`. That includes honouring the
 * project's palette rule: the field is `#0c1017`, never pure black.
 *
 * Satori implements only a subset of CSS - no masks, no repeating background
 * patterns, no `gap`, and every element holding more than a bare string
 * needs an explicit `display`. The marks below are therefore plain
 * positioned divs, which is also how they are cheapest.
 *
 * It also silently drops `right`, so the two right-hand marks simply did not
 * render until every offset was computed from `top` / `left` against the
 * known card size. Verified by rendering the card, not by reading the code.
 */
export const OG_SIZE = { width: 1200, height: 630 } as const;

export const OG = {
  bg: "#0c1017",
  fg: "#eef0f4",
  muted: "#a2aab8",
  accent: "#98bbff",
  dim: "#484d58",
  line: "#2e333d",
} as const;

const TICK = 28;
const TICK_W = 2;
const INSET = 44;

const { width: W, height: H } = OG_SIZE;

/** Four corner brackets, inset from the card edge. */
function Corners() {
  // [vertical sliver, horizontal sliver] per corner, as absolute top/left.
  const marks: { left: number; top: number; width: number; height: number }[] = [];
  for (const left of [true, false]) {
    for (const top of [true, false]) {
      const vx = left ? INSET : W - INSET - TICK_W;
      const hx = left ? INSET : W - INSET - TICK;
      const vy = top ? INSET : H - INSET - TICK;
      const hy = top ? INSET : H - INSET - TICK_W;
      marks.push({ left: vx, top: vy, width: TICK_W, height: TICK });
      marks.push({ left: hx, top: hy, width: TICK, height: TICK_W });
    }
  }
  return (
    <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: W, height: H }}>
      {marks.map((m, i) => (
        <div key={i} style={{ position: "absolute", ...m, background: OG.accent, opacity: 0.55 }} />
      ))}
    </div>
  );
}

/**
 * The display face, matching the page. Satori cannot read WOFF2, so this is
 * a static TTF instance committed under `assets/` and loaded the way the
 * Next 16.5 docs prescribe for `ImageResponse` (`process.cwd()` + a repo
 * path), which is what makes it traceable into the deployment bundle.
 */
export async function ogFonts() {
  // Each path must be ONE literal string inside join(). Building the
  // directory into a variable first defeats Next's file tracing, which then
  // falls back to bundling the whole of `assets/` - 19MB of .fbx/.glb robot
  // models - into both OG serverless functions for the sake of 256KB of
  // fonts. Verified in `.next/server/.../opengraph-image/route.js.nft.json`.
  const [serif, sans, mono] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Newsreader-SemiBold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
    readFile(join(process.cwd(), "assets/fonts/GeistMono-Medium.ttf")),
  ]);
  // All three are required: the moment `fonts` is supplied, Satori stops
  // falling back to its built-in sans and renders EVERY string in whatever
  // is listed - so shipping the serif alone silently set the whole card in
  // the serif and collapsed the three voices into one.
  return [
    { name: "Newsreader", data: serif, style: "normal" as const, weight: 600 as const },
    { name: "Geist", data: sans, style: "normal" as const, weight: 400 as const },
    { name: "Geist Mono", data: mono, style: "normal" as const, weight: 500 as const },
  ];
}

/** The card's headline, in the document voice. */
export function OgTitle({ children, size }: { children: string; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Newsreader",
        fontSize: size,
        lineHeight: 1.06,
        letterSpacing: -1,
      }}
    >
      {children}
    </div>
  );
}

/** Mono-voiced eyebrow with the live dot, mirroring the page's HUD. */
export function OgEyebrow({ children }: { children: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 36 }}>
      <div style={{ display: "flex", width: 8, height: 8, borderRadius: 4, background: OG.accent }} />
      <div
        style={{
          display: "flex",
          marginLeft: 16,
          fontFamily: "Geist Mono",
          fontSize: 21,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: OG.accent,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The standfirst under the title.
 *
 * Size steps down with length so a long headline does not wrap to a second
 * line and orphan its last word - at card scale a single widow is the most
 * visible flaw on the whole image.
 */
export function OgLede({ children }: { children: string }) {
  const size = children.length > 72 ? 29 : children.length > 52 ? 32 : 36;
  return (
    <div style={{ display: "flex", fontSize: size, color: OG.muted, marginTop: 26, lineHeight: 1.35 }}>
      {children}
    </div>
  );
}

/** A rule, then a row of middot-separated facts. Renders nothing when empty. */
export function OgFacts({ facts }: { facts: string[] }) {
  if (facts.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", height: 1, background: OG.line, marginTop: 52 }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 28,
          fontFamily: "Geist Mono",
          fontSize: 22,
          color: OG.muted,
        }}
      >
        {facts.map((f, i) => (
          <div key={f} style={{ display: "flex", alignItems: "center" }}>
            {i > 0 ? <div style={{ display: "flex", margin: "0 18px", color: OG.dim }}>·</div> : null}
            <div style={{ display: "flex" }}>{f}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OgCard({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        position: "relative",
        padding: 96,
        fontFamily: "Geist",
        background: OG.bg,
        color: OG.fg,
      }}
    >
      {/* Accent light pool, top-left, matching the page's aurora. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: -260,
          left: -200,
          width: 820,
          height: 620,
          background: "radial-gradient(circle, rgba(152,187,255,0.20), rgba(152,187,255,0) 70%)",
        }}
      />
      <Corners />
      {children}
    </div>
  );
}
