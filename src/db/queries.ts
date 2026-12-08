import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "./index";
import {
  achievement,
  certification,
  education,
  experience,
  experienceSkill,
  profile,
  project,
  projectSkill,
  skill,
} from "./schema";
import {
  groupSkills,
  toPublicAchievement,
  toPublicCertification,
  toPublicEducation,
  toPublicExperience,
  toPublicProfile,
  toPublicProject,
  toPublicSkill,
} from "./dto";
import type { PublicPortfolio, PublicProject, PublicSkill } from "./public-types";

/**
 * Groups link rows by owner id, preserving the order they arrive in.
 * Callers order the join by the skill's own sortOrder, so each list comes out
 * in the sequence the owner arranged on the Skills page.
 */
function groupByOwner(
  rows: { ownerId: string; skill: PublicSkill }[],
): Map<string, PublicSkill[]> {
  const out = new Map<string, PublicSkill[]>();
  for (const r of rows) {
    const list = out.get(r.ownerId);
    if (list) list.push(r.skill);
    else out.set(r.ownerId, [r.skill]);
  }
  return out;
}

const skillColumns = {
  id: skill.id,
  name: skill.name,
  category: skill.category,
  level: skill.level,
  iconUrl: skill.iconUrl,
};

// Public cached read layer. Every scope sets cacheLife + cacheTag explicitly.
// "max" is right: content only changes on admin edits, and each edit expires
// the "portfolio" tag (see src/server/cache.ts). Never read request data here.

export async function getPublicPortfolio(): Promise<PublicPortfolio> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const [p, ex, ed, pr, sk, ce, ac, prLinks, exLinks] = await Promise.all([
    db.select().from(profile).limit(1),
    db.select().from(experience).orderBy(asc(experience.sortOrder), asc(experience.createdAt)),
    db.select().from(education).orderBy(asc(education.sortOrder), asc(education.createdAt)),
    db.select().from(project).orderBy(asc(project.sortOrder), asc(project.createdAt)),
    db.select().from(skill).orderBy(asc(skill.sortOrder), asc(skill.createdAt)),
    db.select().from(certification).orderBy(asc(certification.sortOrder), asc(certification.createdAt)),
    db.select().from(achievement).orderBy(asc(achievement.sortOrder), asc(achievement.createdAt)),
    db
      .select({ ownerId: projectSkill.projectId, skill: skillColumns })
      .from(projectSkill)
      .innerJoin(skill, eq(skill.id, projectSkill.skillId))
      .orderBy(asc(skill.sortOrder), asc(skill.name)),
    db
      .select({ ownerId: experienceSkill.experienceId, skill: skillColumns })
      .from(experienceSkill)
      .innerJoin(skill, eq(skill.id, experienceSkill.skillId))
      .orderBy(asc(skill.sortOrder), asc(skill.name)),
  ]);

  const projectSkills = groupByOwner(prLinks);
  const experienceSkills = groupByOwner(exLinks);
  const projects = pr.map((row) => toPublicProject(row, projectSkills.get(row.id) ?? []));
  return {
    profile: p[0] ? toPublicProfile(p[0]) : null,
    experiences: ex.map((row) => toPublicExperience(row, experienceSkills.get(row.id) ?? [])),
    education: ed.map(toPublicEducation),
    projects,
    featuredProjects: projects.filter((x) => x.featured),
    skillsByCategory: groupSkills(sk.map(toPublicSkill)),
    certifications: ce.map(toPublicCertification),
    achievements: ac.map(toPublicAchievement),
    generatedAt: new Date().toISOString(),
  };
}

/** Returns null for "not found": errors lose their class across the cache boundary. */
export async function getPublicProjectBySlug(slug: string): Promise<PublicProject | null> {
  "use cache";
  cacheLife("max");
  cacheTag("portfolio");

  const [row] = await db.select().from(project).where(eq(project.slug, slug)).limit(1);
  if (!row) return null;
  const links = await db
    .select({ skill: skillColumns })
    .from(projectSkill)
    .innerJoin(skill, eq(skill.id, projectSkill.skillId))
    .where(eq(projectSkill.projectId, row.id))
    .orderBy(asc(skill.sortOrder), asc(skill.name));
  return toPublicProject(row, links.map((l) => l.skill));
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
