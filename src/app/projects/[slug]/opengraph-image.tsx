import { ImageResponse } from "next/og";
import { getPublicPortfolio, getPublicProjectBySlug } from "@/db/queries";
import { techNames } from "@/db/dto";
import { truncate } from "@/lib/json-ld";
import { OG_SIZE, OgCard, OgText, OgTitle, ogFonts } from "@/lib/og-card";

export const alt = "Project";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [project, { profile }] = await Promise.all([getPublicProjectBySlug(slug), getPublicPortfolio()]);
  const tech = project ? techNames(project.techStack, project.skills).slice(0, 5).join(", ") : "";

  return new ImageResponse(
    (
      <OgCard tone="project">
        <div style={{ display: "flex", flexDirection: "column" }}>
          <OgTitle largest={150} lines={2}>
            {project?.title ?? "Project"}
          </OgTitle>
          {project?.summary ? <OgText>{truncate(project.summary, 150)}</OgText> : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 28 }}>
          <div style={{ display: "flex", maxWidth: 700 }}>{tech}</div>
          <div style={{ display: "flex", fontWeight: 800 }}>{profile?.fullName ?? ""}</div>
        </div>
      </OgCard>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
