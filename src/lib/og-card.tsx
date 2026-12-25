import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

/**
 * Shared frame for the social share cards.
 *
 * Most people meet a portfolio here before they ever meet the page, so the
 * card is a still of the page: the night palette, the same typeface, and the
 * same labels as the map (a rectangle is a project, a pill is a job).
 *
 * The colours are the night tokens from `globals.css` as hex, because Satori
 * cannot parse `oklch()`. Keep them in step.
 *
 * Satori implements a subset of CSS and drops what it does not know without
 * an error. Every element holding more than a bare string needs an explicit
 * `display`, and there is no `right`. Look at the card (`pnpm run og:preview`)
 * rather than trusting the code.
 */
export const OG_SIZE = { width: 1200, height: 630 } as const;

const OG = {
  bg: "#001f18",
  ink: "#ecedde",
  quiet: "#a8c2b3",
  project: "#f3d268",
  onProject: "#0c200b",
  job: "#78d0e5",
  onJob: "#001e29",
} as const;

const INSET = 72;
const ROOM = OG_SIZE.width - INSET * 2;

/**
 * Satori cannot read WOFF2, so the two cuts the card uses are static TTFs
 * under `assets/`, loaded the way the Next 16.5 docs prescribe for
 * `ImageResponse` (`process.cwd()` + a repo path).
 */
export async function ogFonts() {
  // Each path must be ONE literal string inside join(). Building the directory
  // into a variable first defeats Next's file tracing, which then bundles the
  // whole of `assets/` into both share-image functions.
  const [display, text] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/MonaSans-ExtraBold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/MonaSans-Medium.ttf")),
  ]);
  return [
    { name: "Mona Sans", data: display, style: "normal" as const, weight: 800 as const },
    { name: "Mona Sans", data: text, style: "normal" as const, weight: 500 as const },
  ];
}

/** `night` is the page. `project` is the solid label a project has on the map, filling the card. */
export function OgCard({ tone = "night", children }: { tone?: "night" | "project"; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: INSET,
        fontFamily: "Mona Sans",
        fontWeight: 500,
        background: tone === "night" ? OG.bg : OG.project,
        color: tone === "night" ? OG.ink : OG.onProject,
      }}
    >
      {children}
    </div>
  );
}

/** As large as the text allows on `lines` lines, so a long name never runs off the card. */
export function OgTitle({
  children,
  accent = false,
  largest = 128,
  lines = 1,
}: {
  children: string;
  /** Set in the project colour, the way the page sets the owner's name. */
  accent?: boolean;
  largest?: number;
  lines?: number;
}) {
  const size = Math.max(44, Math.min(largest, Math.floor((ROOM * lines) / (children.length * 0.66))));
  return (
    <div
      style={{
        display: "flex",
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: size * -0.04,
        ...(accent ? { color: OG.project } : {}),
      }}
    >
      {children}
    </div>
  );
}

export function OgText({ children }: { children: string }) {
  return (
    <div style={{ display: "flex", marginTop: 26, maxWidth: 940, fontSize: 36, lineHeight: 1.35 }}>{children}</div>
  );
}

export type OgLabel = { text: string; kind: "project" | "job" };

/** The labels that fit on one row, judged by an estimate of their set width. */
function fitRow(labels: OgLabel[]): OgLabel[] {
  let used = 0;
  return labels.filter((label) => {
    const width = label.text.length * 17.5 + 62;
    if (used + width > ROOM) return false;
    used += width;
    return true;
  });
}

/** One row of map labels. Whatever does not fit on the row is left out. */
export function OgLabels({ labels }: { labels: OgLabel[] }) {
  const shown = fitRow(labels);
  if (shown.length === 0) return null;
  return (
    <div style={{ display: "flex" }}>
      {shown.map((label) => (
        <div
          key={`${label.kind}-${label.text}`}
          style={{
            display: "flex",
            marginRight: 16,
            padding: label.kind === "job" ? "11px 26px" : "11px 20px",
            borderRadius: label.kind === "job" ? 40 : 8,
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: -0.6,
            background: label.kind === "job" ? OG.job : OG.project,
            color: label.kind === "job" ? OG.onJob : OG.onProject,
          }}
        >
          {label.text}
        </div>
      ))}
    </div>
  );
}
