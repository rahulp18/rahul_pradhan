import "server-only";
import { asc, count, eq } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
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
  type Achievement,
  type Certification,
  type Education,
  type Experience,
  type Profile,
  type Project,
  type Skill,
  type SkillCategory,
} from "@/db/schema";
import { requireAdmin } from "@/server/auth/guards";
import { utapi } from "@/server/uploadthing/utapi";
import { computeStorage } from "@/server/uploadthing/orphans";

export type CompletenessItem = { label: string; done: boolean };
export type AdminDashboard = {
  counts: {
    experience: number;
    education: number;
    projects: number;
    skills: number;
    certifications: number;
    achievements: number;
  };
  completeness: CompletenessItem[];
  isPlaceholder: boolean;
};

async function countRows(table: PgTable): Promise<number> {
  const [row] = await db.select({ n: count() }).from(table);
  return row?.n ?? 0;
}

/** A skill as the link pickers need it: identity and grouping, nothing else. */
export type SkillOption = { id: string; name: string; category: SkillCategory };

/** Entities that carry linked skills hand the form their ids. */
export type WithSkillIds<T> = T & { skillIds: string[] };

export async function listSkillOptions(): Promise<SkillOption[]> {
  await requireAdmin();
  return db
    .select({ id: skill.id, name: skill.name, category: skill.category })
    .from(skill)
    .orderBy(asc(skill.sortOrder), asc(skill.name));
}

export async function getAdminDashboard(): Promise<AdminDashboard> {
  await requireAdmin();
  const [p, ex, ed, pr, sk, ce, ac] = await Promise.all([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    countRows(experience),
    countRows(education),
    countRows(project),
    countRows(skill),
    countRows(certification),
    countRows(achievement),
  ]);
  const row = p[0];
  const socials = row?.socials ?? {};
  return {
    counts: {
      experience: ex,
      education: ed,
      projects: pr,
      skills: sk,
      certifications: ce,
      achievements: ac,
    },
    completeness: [
      { label: "Full name", done: Boolean(row?.fullName) },
      { label: "Headline", done: Boolean(row?.headline) },
      { label: "Bio", done: Boolean(row?.bio) && !row?.bio.includes("(placeholder") },
      { label: "Location", done: Boolean(row?.location) },
      { label: "Phone", done: Boolean(row?.phone) },
      {
        label: "Social links",
        done: Object.values(socials).some((v) => Boolean(v)),
      },
      { label: "Avatar (uploaded in Phase 4)", done: Boolean(row?.avatarUrl) },
    ],
    isPlaceholder: Boolean(row?.bio.includes("(placeholder")),
  };
}

export async function getProfileForEdit(): Promise<Profile | null> {
  await requireAdmin();
  const [row] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  return row ?? null;
}

export async function listExperience(): Promise<Experience[]> {
  await requireAdmin();
  return db.select().from(experience).orderBy(asc(experience.sortOrder), asc(experience.createdAt));
}
export async function getExperience(
  id: string,
): Promise<WithSkillIds<Experience> | null> {
  await requireAdmin();
  const [row] = await db.select().from(experience).where(eq(experience.id, id)).limit(1);
  if (!row) return null;
  const links = await db
    .select({ skillId: experienceSkill.skillId })
    .from(experienceSkill)
    .innerJoin(skill, eq(skill.id, experienceSkill.skillId))
    .where(eq(experienceSkill.experienceId, id))
    .orderBy(asc(skill.sortOrder), asc(skill.name));
  return { ...row, skillIds: links.map((l) => l.skillId) };
}

export async function listEducation(): Promise<Education[]> {
  await requireAdmin();
  return db.select().from(education).orderBy(asc(education.sortOrder), asc(education.createdAt));
}
export async function getEducation(id: string): Promise<Education | null> {
  await requireAdmin();
  const [row] = await db.select().from(education).where(eq(education.id, id)).limit(1);
  return row ?? null;
}

export async function listProjects(): Promise<Project[]> {
  await requireAdmin();
  return db.select().from(project).orderBy(asc(project.sortOrder), asc(project.createdAt));
}
export async function getProject(
  id: string,
): Promise<WithSkillIds<Project> | null> {
  await requireAdmin();
  const [row] = await db.select().from(project).where(eq(project.id, id)).limit(1);
  if (!row) return null;
  const links = await db
    .select({ skillId: projectSkill.skillId })
    .from(projectSkill)
    .innerJoin(skill, eq(skill.id, projectSkill.skillId))
    .where(eq(projectSkill.projectId, id))
    .orderBy(asc(skill.sortOrder), asc(skill.name));
  return { ...row, skillIds: links.map((l) => l.skillId) };
}

export async function listSkills(): Promise<Skill[]> {
  await requireAdmin();
  return db.select().from(skill).orderBy(asc(skill.sortOrder), asc(skill.createdAt));
}
export async function getSkill(id: string): Promise<Skill | null> {
  await requireAdmin();
  const [row] = await db.select().from(skill).where(eq(skill.id, id)).limit(1);
  return row ?? null;
}

export async function listCertifications(): Promise<Certification[]> {
  await requireAdmin();
  return db.select().from(certification).orderBy(asc(certification.sortOrder), asc(certification.createdAt));
}
export async function getCertification(id: string): Promise<Certification | null> {
  await requireAdmin();
  const [row] = await db.select().from(certification).where(eq(certification.id, id)).limit(1);
  return row ?? null;
}

export async function listAchievements(): Promise<Achievement[]> {
  await requireAdmin();
  return db.select().from(achievement).orderBy(asc(achievement.sortOrder), asc(achievement.createdAt));
}
export async function getAchievement(id: string): Promise<Achievement | null> {
  await requireAdmin();
  const [row] = await db.select().from(achievement).where(eq(achievement.id, id)).limit(1);
  return row ?? null;
}

export async function getStorageOverview() {
  await requireAdmin();
  const [usage, storage] = await Promise.all([utapi.getUsageInfo(), computeStorage()]);
  return { usage, ...storage };
}
