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
import { OG_SIZE, OgCard, OgLabels, OgTitle, ogFonts } from "../src/lib/og-card";
import { POSITIONING } from "../src/lib/positioning";

async function main() {
  const res = new ImageResponse(
    (
      <OgCard>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <OgTitle accent>Rahul Pradhan</OgTitle>
          <div style={{ display: "flex", marginTop: 14 }}>
            <OgTitle largest={68} lines={2}>
              {POSITIONING}
            </OgTitle>
          </div>
        </div>
        <OgLabels
          labels={[
            { text: "Portfolio Tour", kind: "project" },
            { text: "Example Labs", kind: "job" },
            { text: "TaskFlow", kind: "project" },
            { text: "Sample Systems", kind: "job" },
          ]}
        />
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
