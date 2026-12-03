import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "./index";
import {
  achievement,
  certification,
  education,
  experience,
  guideScript,
  profile,
  project,
  skill,
  skillCategoryEnum,
  type Achievement,
  type Certification,
  type Education,
  type Experience,
  type GuideScript,
  type Profile,
  type Project,
  type Skill,
  type SkillCategory,
} from "./schema";

export async function getProfile(): Promise<Profile | null> {
  const [row] = await db.select().from(profile).limit(1);
  return row ?? null;
}

export function getExperiences(): Promise<Experience[]> {
  return db
    .select()
    .from(experience)
    .orderBy(asc(experience.sortOrder), asc(experience.createdAt));
}

export function getEducation(): Promise<Education[]> {
  return db
    .select()
    .from(education)
    .orderBy(asc(education.sortOrder), asc(education.createdAt));
}

export function getProjects(): Promise<Project[]> {
  return db
    .select()
    .from(project)
    .orderBy(asc(project.sortOrder), asc(project.createdAt));
}

export function getFeaturedProjects(): Promise<Project[]> {
  return db
    .select()
    .from(project)
    .where(eq(project.featured, true))
    .orderBy(asc(project.sortOrder), asc(project.createdAt));
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const [row] = await db
    .select()
    .from(project)
    .where(eq(project.slug, slug))
    .limit(1);
  return row ?? null;
}

export function getSkills(): Promise<Skill[]> {
  return db
    .select()
    .from(skill)
    .orderBy(asc(skill.sortOrder), asc(skill.createdAt));
}

export async function getSkillsGroupedByCategory(): Promise<
  Record<SkillCategory, Skill[]>
> {
  const rows = await getSkills();
  const grouped = Object.fromEntries(
    skillCategoryEnum.enumValues.map((c) => [c, [] as Skill[]]),
  ) as Record<SkillCategory, Skill[]>;
  for (const row of rows) grouped[row.category].push(row);
  return grouped;
}

export function getCertifications(): Promise<Certification[]> {
  return db
    .select()
    .from(certification)
    .orderBy(asc(certification.sortOrder), asc(certification.createdAt));
}

export function getAchievements(): Promise<Achievement[]> {
  return db
    .select()
    .from(achievement)
    .orderBy(asc(achievement.sortOrder), asc(achievement.createdAt));
}

export function getGuideScripts(): Promise<GuideScript[]> {
  return db
    .select()
    .from(guideScript)
    .orderBy(asc(guideScript.sortOrder), asc(guideScript.createdAt));
}

export type Portfolio = {
  profile: Profile | null;
  experiences: Experience[];
  education: Education[];
  projects: Project[];
  featuredProjects: Project[];
  skills: Skill[];
  skillsByCategory: Record<SkillCategory, Skill[]>;
  certifications: Certification[];
  achievements: Achievement[];
  guideScripts: GuideScript[];
};

export async function getPortfolio(): Promise<Portfolio> {
  const [
    profileRow,
    experiences,
    educationRows,
    projects,
    featuredProjects,
    skills,
    skillsByCategory,
    certifications,
    achievements,
    guideScripts,
  ] = await Promise.all([
    getProfile(),
    getExperiences(),
    getEducation(),
    getProjects(),
    getFeaturedProjects(),
    getSkills(),
    getSkillsGroupedByCategory(),
    getCertifications(),
    getAchievements(),
    getGuideScripts(),
  ]);
  return {
    profile: profileRow,
    experiences,
    education: educationRows,
    projects,
    featuredProjects,
    skills,
    skillsByCategory,
    certifications,
    achievements,
    guideScripts,
  };
}
