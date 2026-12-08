import { SKILL_CATEGORIES } from "@/lib/admin-options";
import type {
  Achievement,
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  Skill,
} from "./schema";
import type {
  PublicAchievement,
  PublicCertification,
  PublicEducation,
  PublicExperience,
  PublicProfile,
  PublicProject,
  PublicSkill,
  PublicSkillGroup,
} from "./public-types";

// Pure mappers: no DB, no Next imports. Keys, timestamps and sortOrder never leave.

export function toPublicProfile(r: Profile): PublicProfile {
  const socials: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.socials)) if (v) socials[k] = v;
  return {
    fullName: r.fullName,
    headline: r.headline,
    bio: r.bio,
    location: r.location,
    // `phone` is intentionally omitted for privacy; the owner can opt in by adding it here.
    email: r.email,
    avatarUrl: r.avatarUrl,
    resumeUrl: r.resumeUrl,
    socials,
    availableForWork: r.availableForWork,
  };
}

export function toPublicExperience(
  r: Experience,
  skills: PublicSkill[] = [],
): PublicExperience {
  return {
    id: r.id,
    company: r.company,
    role: r.role,
    employmentType: r.employmentType,
    location: r.location,
    isRemote: r.isRemote,
    companyUrl: r.companyUrl,
    logoUrl: r.logoUrl,
    startDate: r.startDate,
    endDate: r.endDate,
    description: r.description,
    highlights: r.highlights,
    techStack: r.techStack,
    skills,
  };
}

export function toPublicEducation(r: Education): PublicEducation {
  return {
    id: r.id,
    institution: r.institution,
    degree: r.degree,
    fieldOfStudy: r.fieldOfStudy,
    location: r.location,
    logoUrl: r.logoUrl,
    startDate: r.startDate,
    endDate: r.endDate,
    grade: r.grade,
    description: r.description,
  };
}

export function toPublicProject(
  r: Project,
  skills: PublicSkill[] = [],
): PublicProject {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    summary: r.summary,
    description: r.description,
    coverUrl: r.coverUrl,
    gallery: r.gallery.map((g) => ({ url: g.url, alt: g.alt ?? "" })),
    techStack: r.techStack,
    skills,
    repoUrl: r.repoUrl,
    liveUrl: r.liveUrl,
    featured: r.featured,
    startDate: r.startDate,
    endDate: r.endDate,
  };
}

export function toPublicSkill(r: Skill): PublicSkill {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    level: r.level,
    iconUrl: r.iconUrl,
  };
}

export function groupSkills(skills: PublicSkill[]): PublicSkillGroup[] {
  return SKILL_CATEGORIES.map((c) => ({
    category: c.value,
    label: c.label,
    skills: skills.filter((s) => s.category === c.value),
  })).filter((g) => g.skills.length > 0);
}

export function toPublicCertification(r: Certification): PublicCertification {
  return {
    id: r.id,
    name: r.name,
    issuer: r.issuer,
    issueDate: r.issueDate,
    expiryDate: r.expiryDate,
    credentialId: r.credentialId,
    credentialUrl: r.credentialUrl,
  };
}

export function toPublicAchievement(r: Achievement): PublicAchievement {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    date: r.date,
    url: r.url,
  };
}

/**
 * Free-text tags that no linked skill already covers.
 *
 * Linked skills are the canonical list, so a `techStack` entry naming the same
 * thing would read as a duplicate chip. Compared case- and separator-insensitively
 * so "Node.js" and "nodejs" count as one.
 */
export function extraTechTags(techStack: string[], skills: PublicSkill[]): string[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const covered = new Set(skills.map((s) => norm(s.name)));
  return techStack.filter((t) => !covered.has(norm(t)));
}

/** Linked skill names first, then the tags they do not already cover. */
export function techNames(techStack: string[], skills: PublicSkill[]): string[] {
  return [...skills.map((s) => s.name), ...extraTechTags(techStack, skills)];
}
