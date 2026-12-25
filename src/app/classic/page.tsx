import { ComingSoon, JsonLd, PublicShell } from "@/components/public/public-shell";
import { AboutSection } from "@/components/public/sections/about-section";
import { ContactSection } from "@/components/public/sections/contact-section";
import { QualificationsSection } from "@/components/public/sections/education-section";
import { ExperienceSection } from "@/components/public/sections/experience-section";
import { ProjectsSection } from "@/components/public/sections/projects-section";
import { SkillsSection } from "@/components/public/sections/skills-section";
import { getPublicPortfolio } from "@/db/queries";
import { env } from "@/lib/env";
import { markdownToPlain, personJsonLd, truncate } from "@/lib/json-ld";
import { getSiteUrl } from "@/lib/site";
import { buildWorkMap } from "@/lib/work-map";
import type { Metadata } from "next";
import Link from "next/link";

/**
 * The written portfolio, one scroll.
 *
 * This is the page the home route used to be. `/` now opens the assistant, so
 * everything that has to exist as *text* - the SEO surface, the print surface,
 * the no-JavaScript fallback and the anchor targets the assistant's answers
 * link into - lives here.
 *
 * It is a plain server component with no client state of its own, so it keeps
 * rendering identically whether or not the assistant is configured.
 */

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPublicPortfolio();
  if (!profile) return { title: "Portfolio", alternates: { canonical: "/classic" } };
  const title = `${profile.fullName} | ${profile.headline}`;
  const description = truncate(`${profile.headline}. ${markdownToPlain(profile.bio)}`, 160);
  return {
    title,
    description,
    alternates: { canonical: "/classic" },
    openGraph: {
      type: "profile",
      title,
      description,
      url: "/classic",
      siteName: profile.fullName,
      // Setting `openGraph` here replaces the root's, image included, so it is named again.
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: profile.fullName }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Back to the assistant. Only shown when there is an assistant to go back to. */
function AskAction() {
  if (!env.hasAssistant) return null;
  return (
    <Link href="/" className="action action-solid action-small">
      <span>
        Ask<span className="hidden sm:inline"> the assistant</span>
      </span>
    </Link>
  );
}

export default async function ClassicPortfolio() {
  const portfolio = await getPublicPortfolio();
  const { profile } = portfolio;

  if (!profile) {
    return (
      <ComingSoon
        action={
          <Link href="/" className="action">
            Back to home
          </Link>
        }
      />
    );
  }

  return (
    <PublicShell portfolio={portfolio} headerAction={<AskAction />}>
      <JsonLd data={personJsonLd(portfolio, getSiteUrl())} />
      <AboutSection profile={profile} map={buildWorkMap(portfolio)} />
      <ProjectsSection projects={portfolio.projects} />
      <ExperienceSection
        experiences={portfolio.experiences}
        education={portfolio.education}
        generatedAt={portfolio.generatedAt}
      />
      <SkillsSection groups={portfolio.skillsByCategory} />
      <QualificationsSection
        education={portfolio.education}
        certifications={portfolio.certifications}
        achievements={portfolio.achievements}
      />
      <ContactSection profile={profile} />
    </PublicShell>
  );
}
