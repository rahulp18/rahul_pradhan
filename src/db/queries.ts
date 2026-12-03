import "server-only";
import { cacheLife, cacheTag } from "next/cache";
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
} from "./schema";
import {
  groupSkills,
  toPublicAchievement,
  toPublicCertification,
  toPublicEducation,
  toPublicExperience,
  toPublicGuideScript,
  toPublicProfile,
  toPublicProject,
  toPublicSkill,
} from "./dto";
import type { PublicPortfolio, PublicProject } from "./public-types";

// Public cached read layer. Every scope sets cacheLife + cacheTag explicitly.
// "max" is right: content only changes on admin edits, and each edit expires
// the "portfolio" tag (see src/server/cache.ts). Never read request data here.

export async function getPublicPortfolio(): Promise<PublicPortfolio> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const [p, ex, ed, pr, sk, ce, ac, gu] = await Promise.all([
    db.select().from(profile).limit(1),
    db.select().from(experience).orderBy(asc(experience.sortOrder), asc(experience.createdAt)),
    db.select().from(education).orderBy(asc(education.sortOrder), asc(education.createdAt)),
    db.select().from(project).orderBy(asc(project.sortOrder), asc(project.createdAt)),
    db.select().from(skill).orderBy(asc(skill.sortOrder), asc(skill.createdAt)),
    db.select().from(certification).orderBy(asc(certification.sortOrder), asc(certification.createdAt)),
    db.select().from(achievement).orderBy(asc(achievement.sortOrder), asc(achievement.createdAt)),
    db.select().from(guideScript).orderBy(asc(guideScript.sortOrder), asc(guideScript.createdAt)),
  ]);

  const projects = pr.map(toPublicProject);
  return {
    profile: p[0] ? toPublicProfile(p[0]) : null,
    experiences: ex.map(toPublicExperience),
    education: ed.map(toPublicEducation),
    projects,
    featuredProjects: projects.filter((x) => x.featured),
    skillsByCategory: groupSkills(sk.map(toPublicSkill)),
    certifications: ce.map(toPublicCertification),
    achievements: ac.map(toPublicAchievement),
    guide: gu.map(toPublicGuideScript),
    generatedAt: new Date().toISOString(),
  };
}

/** Returns null for "not found": errors lose their class across the cache boundary. */
export async function getPublicProjectBySlug(slug: string): Promise<PublicProject | null> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const [row] = await db.select().from(project).where(eq(project.slug, slug)).limit(1);
  return row ? toPublicProject(row) : null;
}

export async function getPublicProjectSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const rows = await db
    .select({ slug: project.slug })
    .from(project)
    .orderBy(asc(project.sortOrder), asc(project.createdAt));
  return rows.map((r) => r.slug);
}
