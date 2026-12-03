import { getPublicPortfolio } from "@/db/queries";
import { Landing } from "@/components/public/landing";
import type { TourData } from "@/three/tour-data";
import { TourExperience } from "@/three/tour-experience";

export default async function Home() {
  const portfolio = await getPublicPortfolio();
  const { profile, generatedAt } = portfolio;

  // Only a small serializable subset crosses into the client 3D bundle.
  const data: TourData | null = profile
    ? {
        fullName: profile.fullName,
        headline: profile.headline,
        guide: portfolio.guide.map((g) => ({ station: g.station, title: g.title, lines: g.lines })),
        available: {
          about: true,
          experience: portfolio.experiences.length > 0,
          education: portfolio.education.length > 0,
          projects: portfolio.projects.length > 0,
          skills: portfolio.skillsByCategory.some((g) => g.skills.length > 0),
          contact: true,
        },
      }
    : null;

  return (
    <>
      {/* Server-rendered landing: SEO text, JS-off view, and the surface shown until the tour mounts. */}
      <Landing profile={profile} generatedAt={generatedAt} />
      {data ? <TourExperience data={data} /> : null}
    </>
  );
}
