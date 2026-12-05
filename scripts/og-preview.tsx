/**
 * Renders the share card to a PNG without needing the database or a deploy.
 *
 * `pnpm run og:preview [outfile]` - defaults to `.next/og-preview.png`.
 * Satori silently drops unsupported CSS rather than erroring, so the only
 * way to know a share card is right is to look at one.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard, OgEyebrow, OgFacts, OgLede, OgTitle, ogFonts } from "../src/lib/og-card";

async function main() {
const res = new ImageResponse(
  (
    <OgCard>
      <OgEyebrow>Portfolio</OgEyebrow>
      <OgTitle size={92}>Rahul Pradhan</OgTitle>
      <OgLede>Full-stack software engineer building fast, friendly web apps</OgLede>
      <OgFacts facts={["Available for work", "Bengaluru, India", "6 projects", "3 roles"]} />
    </OgCard>
  ),
  { ...OG_SIZE, fonts: await ogFonts() },
);

  const out = process.argv[2] ?? ".next/og-preview.png";
  const buf = Buffer.from(await res.arrayBuffer());
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buf);
  console.log(`wrote ${buf.length} bytes to ${out}`);
}
void main();
