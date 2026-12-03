import type { Metadata } from "next";
import Link from "next/link";
import { getPublicPortfolio } from "@/db/queries";
import { getSiteUrl } from "@/lib/site";
import { markdownToPlain, personJsonLd, truncate } from "@/lib/json-ld";
import { JsonLd, PublicShell } from "@/components/public/public-shell";
import { AboutSection } from "@/components/public/sections/about-section";
import { ContactSection } from "@/components/public/sections/contact-section";
import { CredentialsSection } from "@/components/public/sections/credentials-section";
import { EducationSection } from "@/components/public/sections/education-section";
import { ExperienceSection } from "@/components/public/sections/experience-section";
import { ProjectsSection } from "@/components/public/sections/projects-section";
import { SkillsSection } from "@/components/public/sections/skills-section";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getPublicPortfolio();
  if (!profile) return { title: "Portfolio", alternates: { canonical: "/classic" } };
  const title = `${profile.fullName} | ${profile.headline}`;
  const description = truncate(`${profile.headline}. ${markdownToPlain(profile.bio)}`, 160);
  return {
    title,
    description,
    alternates: { canonical: "/classic" },
    openGraph: { type: "profile", title, description, url: "/classic", siteName: profile.fullName },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ClassicPage() {
  const portfolio = await getPublicPortfolio();
  const { profile } = portfolio;

  if (!profile) {
    return (
      <main className="grid min-h-screen place-items-center bg-phase-bg px-6 text-center">
        <div className="max-w-md space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight">Content coming soon</h1>
          <p className="text-muted-foreground">This portfolio is being put together. Please check back shortly.</p>
          <Link href="/" className="inline-block text-sm underline underline-offset-4 hover:text-phase-accent">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <PublicShell portfolio={portfolio}>
      <JsonLd data={personJsonLd(portfolio, getSiteUrl())} />
      <AboutSection profile={profile} />
      <ExperienceSection experiences={portfolio.experiences} generatedAt={portfolio.generatedAt} />
      <EducationSection education={portfolio.education} />
      <ProjectsSection projects={portfolio.projects} />
      <SkillsSection groups={portfolio.skillsByCategory} />
      <CredentialsSection certifications={portfolio.certifications} achievements={portfolio.achievements} />
      <ContactSection profile={profile} />
    </PublicShell>
  );
}
