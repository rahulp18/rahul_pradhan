import type { ReactNode } from "react";
import type { PublicPortfolio } from "@/db/public-types";
import type { StationId } from "@/store/tour-logic";
import { AboutPanel } from "./about-panel";
import { stationAvailability } from "./availability";
import { ContactPanel } from "./contact-panel";
import { EducationPanel } from "./education-panel";
import { ExperiencePanel } from "./experience-panel";
import { ProjectsPanel } from "./projects-panel";
import { SkillsPanel } from "./skills-panel";

/** One server-rendered node per AVAILABLE station. Data comes only from `portfolio` (no queries here). */
export function buildTourPanels(portfolio: PublicPortfolio): Partial<Record<StationId, ReactNode>> {
  const { profile } = portfolio;
  const available = stationAvailability(portfolio);
  const panels: Partial<Record<StationId, ReactNode>> = {};
  if (!profile) return panels;
  if (available.about) panels.about = <AboutPanel profile={profile} />;
  if (available.experience)
    panels.experience = <ExperiencePanel experiences={portfolio.experiences} generatedAt={portfolio.generatedAt} />;
  if (available.education)
    panels.education = (
      <EducationPanel
        education={portfolio.education}
        certifications={portfolio.certifications}
        achievements={portfolio.achievements}
      />
    );
  if (available.projects)
    panels.projects = <ProjectsPanel featured={portfolio.featuredProjects} projects={portfolio.projects} />;
  if (available.skills) panels.skills = <SkillsPanel groups={portfolio.skillsByCategory} />;
  if (available.contact) panels.contact = <ContactPanel profile={profile} />;
  return panels;
}
