import { ImageResponse } from "next/og";
import { getPublicPortfolio } from "@/db/queries";
import { OG_SIZE, OgCard, OgEyebrow, OgFacts, OgLede, OgTitle, ogFonts } from "@/lib/og-card";

export const alt = "Portfolio";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const { profile, projects, experiences } = await getPublicPortfolio();
  const name = profile?.fullName ?? "Portfolio";
  const headline = profile?.headline ?? "";

  // The metadata voice the page uses, and only facts it can prove.
  const facts = [
    profile?.availableForWork ? "Available for work" : null,
    profile?.location ?? null,
    projects.length > 0 ? `${projects.length} ${projects.length === 1 ? "project" : "projects"}` : null,
    experiences.length > 0 ? `${experiences.length} ${experiences.length === 1 ? "role" : "roles"}` : null,
  ].filter((f): f is string => Boolean(f));

  return new ImageResponse(
    (
      <OgCard>
        <OgEyebrow>Portfolio</OgEyebrow>
        <OgTitle size={92}>{name}</OgTitle>
        {headline ? <OgLede>{headline}</OgLede> : null}
        <OgFacts facts={facts} />
      </OgCard>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
