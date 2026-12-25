import { ImageResponse } from "next/og";
import { getPublicPortfolio } from "@/db/queries";
import { OG_SIZE, OgCard, OgLabels, OgTitle, ogFonts, type OgLabel } from "@/lib/og-card";
import { POSITIONING } from "@/lib/positioning";

export const alt = "Portfolio";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const { profile, projects, experiences } = await getPublicPortfolio();

  // Alternating, so a long list of one kind cannot push the other off the row.
  const companies = [...new Set(experiences.map((e) => e.company))];
  const labels = Array.from({ length: Math.max(projects.length, companies.length) }).flatMap((_, i): OgLabel[] => {
    const project = projects[i];
    const company = companies[i];
    return [
      ...(project ? [{ text: project.title, kind: "project" as const }] : []),
      ...(company ? [{ text: company, kind: "job" as const }] : []),
    ];
  });

  return new ImageResponse(
    (
      <OgCard>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <OgTitle accent>{profile?.fullName ?? "Portfolio"}</OgTitle>
          {profile ? (
            <div style={{ display: "flex", marginTop: 14 }}>
              <OgTitle largest={68} lines={2}>
                {POSITIONING}
              </OgTitle>
            </div>
          ) : null}
        </div>
        <OgLabels labels={labels} />
      </OgCard>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
