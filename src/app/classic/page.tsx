import { JsonLd, PublicShell } from "@/components/public/public-shell";
import { AboutSection } from "@/components/public/sections/about-section";
import { ContactSection } from "@/components/public/sections/contact-section";
import { CredentialsSection } from "@/components/public/sections/credentials-section";
import { EducationSection } from "@/components/public/sections/education-section";
import { ExperienceSection } from "@/components/public/sections/experience-section";
import { ProjectsSection } from "@/components/public/sections/projects-section";
import { SkillsSection } from "@/components/public/sections/skills-section";
import { getPublicPortfolio } from "@/db/queries";
import { env } from "@/lib/env";
import { markdownToPlain, personJsonLd, truncate } from "@/lib/json-ld";
import { heroFocus, heroStats } from "@/lib/portfolio-stats";
import { getSiteUrl } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { SparklesIcon } from "lucide-react";

/**
 * The written portfolio: seven sections, one scroll.
 *
 * This is the page the home route used to be. `/` now opens the assistant, so
 * everything that has to exist as *text* - the SEO surface, the print surface,
 * the no-JavaScript fallback and the anchor targets the assistant's answers
 * link into - lives here, unchanged.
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
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Back to the assistant. Only shown when there is an assistant to go back to. */
function AskAction() {
  if (!env.hasAssistant) return null;
  return (
    <Link
      href="/"
      className="mono-data inline-flex h-9 items-center gap-1.5 rounded-full border border-phase-accent/30 bg-phase-accent-soft/60 px-3 text-[0.6875rem] font-medium tracking-wide text-phase-accent uppercase transition-colors hover:border-phase-accent/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <SparklesIcon className="size-3.5" aria-hidden />
      <span className="hidden sm:inline">Ask</span>
      <span className="sr-only sm:hidden">Ask the assistant</span>
    </Link>
  );
}

export default async function ClassicPortfolio() {
  const portfolio = await getPublicPortfolio();
  const { profile } = portfolio;

  if (!profile) {
    return (
      <main className="bg-grain relative isolate grid min-h-screen place-items-center overflow-hidden bg-phase-bg px-6 text-center">
        <div aria-hidden className="aurora -z-10" />
        <div className="panel relative max-w-md px-8 py-10">
          <p className="eyebrow text-phase-accent">Portfolio</p>
          <h1 className="display mt-4 text-3xl">Content coming soon</h1>
          <p className="mt-3 text-muted-foreground">
            This portfolio is being put together. Please check back shortly.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-phase-accent/40 hover:text-phase-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <PublicShell portfolio={portfolio} headerAction={<AskAction />}>
      <JsonLd data={personJsonLd(portfolio, getSiteUrl())} />
      <AboutSection profile={profile} stats={heroStats(portfolio)} focus={heroFocus(portfolio)} />
      <ProjectsSection projects={portfolio.projects} />
      <ExperienceSection experiences={portfolio.experiences} generatedAt={portfolio.generatedAt} />
      <SkillsSection groups={portfolio.skillsByCategory} />
      <EducationSection education={portfolio.education} />
      <CredentialsSection
        certifications={portfolio.certifications}
        achievements={portfolio.achievements}
      />
      <ContactSection profile={profile} />
    </PublicShell>
  );
}
