import type { Metadata } from "next";
import { getPublicPortfolio } from "@/db/queries";
import { Landing } from "@/components/public/landing";
import { stationAvailability } from "@/components/tour/panels/availability";
import { buildTourPanels } from "@/components/tour/panels/build-tour-panels";
import type { TourData } from "@/three/tour-data";
import { TourExperience } from "@/three/tour-experience";

// `?station=` deep links must not compete in search: canonicalise to `/`. Static metadata keeps `/` static.
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const portfolio = await getPublicPortfolio();
  const { profile, generatedAt } = portfolio;

  // Only a small serializable subset crosses into the client 3D bundle.
  const data: TourData | null = profile
    ? {
        fullName: profile.fullName,
        headline: profile.headline,
        guide: portfolio.guide.map((g) => ({ station: g.station, title: g.title, lines: g.lines })),
        available: stationAvailability(portfolio),
      }
    : null;

  return (
    <>
      {/* Server-rendered landing: SEO text, JS-off view, and the surface shown until the tour mounts. */}
      <Landing profile={profile} generatedAt={generatedAt} />
      {data ? <TourExperience data={data} panels={buildTourPanels(portfolio)} /> : null}
    </>
  );
}
