import type {
  Achievement,
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  Skill,
} from "@/db/schema";
import type {
  AchievementFormInput,
  CertificationFormInput,
  EducationFormInput,
  ExperienceFormInput,
  ProfileFormInput,
  ProjectFormInput,
  SkillFormInput,
} from "@/db/validators";
import type { WithSkillIds } from "@/server/admin/queries";

/** DB row -> form defaults (null becomes ""). Pure; safe to call from server pages. */

export const emptyExperience: ExperienceFormInput = {
  company: "",
  role: "",
  employmentType: "full_time",
  location: "",
  isRemote: false,
  companyUrl: "",
  startDate: "",
  endDate: "",
  description: "",
  highlights: [],
  techStack: [],
  skillIds: [],
};
export function experienceDefaults(
  r: WithSkillIds<Experience>,
): ExperienceFormInput {
  return {
    company: r.company,
    role: r.role,
    employmentType: r.employmentType,
    location: r.location ?? "",
    isRemote: r.isRemote,
    companyUrl: r.companyUrl ?? "",
    startDate: r.startDate,
    endDate: r.endDate ?? "",
    description: r.description ?? "",
    highlights: r.highlights,
    techStack: r.techStack,
    skillIds: r.skillIds,
  };
}

export const emptyEducation: EducationFormInput = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  location: "",
  startDate: "",
  endDate: "",
  grade: "",
  description: "",
};
export function educationDefaults(r: Education): EducationFormInput {
  return {
    institution: r.institution,
    degree: r.degree,
    fieldOfStudy: r.fieldOfStudy ?? "",
    location: r.location ?? "",
    startDate: r.startDate,
    endDate: r.endDate ?? "",
    grade: r.grade ?? "",
    description: r.description ?? "",
  };
}

export const emptyProject: ProjectFormInput = {
  title: "",
  slug: "",
  summary: "",
  description: "",
  techStack: [],
  repoUrl: "",
  liveUrl: "",
  featured: false,
  startDate: "",
  endDate: "",
  skillIds: [],
};
export function projectDefaults(r: WithSkillIds<Project>): ProjectFormInput {
  return {
    title: r.title,
    slug: r.slug,
    summary: r.summary,
    description: r.description ?? "",
    techStack: r.techStack,
    repoUrl: r.repoUrl ?? "",
    liveUrl: r.liveUrl ?? "",
    featured: r.featured,
    startDate: r.startDate ?? "",
    endDate: r.endDate ?? "",
    skillIds: r.skillIds,
  };
}

export const emptySkill: SkillFormInput = {
  name: "",
  category: "language",
  level: 3,
};
export function skillDefaults(r: Skill): SkillFormInput {
  return { name: r.name, category: r.category, level: r.level };
}

export const emptyCertification: CertificationFormInput = {
  name: "",
  issuer: "",
  issueDate: "",
  expiryDate: "",
  credentialId: "",
  credentialUrl: "",
};
export function certificationDefaults(r: Certification): CertificationFormInput {
  return {
    name: r.name,
    issuer: r.issuer,
    issueDate: r.issueDate ?? "",
    expiryDate: r.expiryDate ?? "",
    credentialId: r.credentialId ?? "",
    credentialUrl: r.credentialUrl ?? "",
  };
}

export const emptyAchievement: AchievementFormInput = {
  title: "",
  description: "",
  date: "",
  url: "",
};
export function achievementDefaults(r: Achievement): AchievementFormInput {
  return {
    title: r.title,
    description: r.description ?? "",
    date: r.date ?? "",
    url: r.url ?? "",
  };
}

export function profileDefaults(r: Profile | null): ProfileFormInput {
  return {
    fullName: r?.fullName ?? "",
    headline: r?.headline ?? "",
    bio: r?.bio ?? "",
    location: r?.location ?? "",
    email: r?.email ?? "",
    phone: r?.phone ?? "",
    socials: {
      github: r?.socials.github ?? "",
      linkedin: r?.socials.linkedin ?? "",
      twitter: r?.socials.twitter ?? "",
      website: r?.socials.website ?? "",
    },
    availableForWork: r?.availableForWork ?? false,
  };
}
