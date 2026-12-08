import { ImageResponse } from "next/og";
import { getPublicProjectBySlug } from "@/db/queries";
import { techNames } from "@/db/dto";
import { OG_SIZE, OgCard, OgEyebrow, OgFacts, OgLede, OgTitle, ogFonts } from "@/lib/og-card";

export const alt = "Project";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);
  const title = project?.title ?? "Project";
  const summary = project?.summary ?? "";

  // Four chips is the most that fits on one line at this size without the
  // row wrapping into the rule beneath it.
  const facts = project ? techNames(project.techStack, project.skills).slice(0, 4) : [];

  return new ImageResponse(
    (
      <OgCard>
        <OgEyebrow>{project?.featured ? "Featured project" : "Project"}</OgEyebrow>
        <OgTitle size={80}>{title}</OgTitle>
        {summary ? <OgLede>{summary.slice(0, 160)}</OgLede> : null}
        <OgFacts facts={facts} />
      </OgCard>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
