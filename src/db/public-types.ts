import type { EmploymentType, SkillCategory } from "./schema";

/** Public, serializable shapes. No upload keys, timestamps, or private fields. */

export type PublicProfile = {
  fullName: string;
  headline: string;
  bio: string;
  location: string | null;
  email: string;
  avatarUrl: string | null;
  resumeUrl: string | null;
  socials: Record<string, string>;
  availableForWork: boolean;
};

export type PublicExperience = {
  id: string;
  company: string;
  role: string;
  employmentType: EmploymentType;
  location: string | null;
  isRemote: boolean;
  companyUrl: string | null;
  logoUrl: string | null;
  startDate: string;
  endDate: string | null;
  description: string | null;
  highlights: string[];
  /** Free-text tags the owner typed. May overlap `skills`; dedupe on display. */
  techStack: string[];
  /** Skills linked from the Skills catalogue, in the owner's skill order. */
  skills: PublicSkill[];
};

export type PublicEducation = {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  location: string | null;
  logoUrl: string | null;
  startDate: string;
  endDate: string | null;
  grade: string | null;
  description: string | null;
};

export type PublicProject = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string | null;
  coverUrl: string | null;
  gallery: { url: string; alt: string }[];
  /** Free-text tags the owner typed. May overlap `skills`; dedupe on display. */
  techStack: string[];
  /** Skills linked from the Skills catalogue, in the owner's skill order. */
  skills: PublicSkill[];
  repoUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
  startDate: string | null;
  endDate: string | null;
};

export type PublicSkill = {
  id: string;
  name: string;
  category: SkillCategory;
  level: number;
  iconUrl: string | null;
};

export type PublicCertification = {
  id: string;
  name: string;
  issuer: string;
  issueDate: string | null;
  expiryDate: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
};

export type PublicAchievement = {
  id: string;
  title: string;
  description: string | null;
  date: string | null;
  url: string | null;
};

export type PublicSkillGroup = {
  category: SkillCategory;
  label: string;
  skills: PublicSkill[];
};

export type PublicPortfolio = {
  profile: PublicProfile | null;
  experiences: PublicExperience[];
  education: PublicEducation[];
  projects: PublicProject[];
  featuredProjects: PublicProject[];
  skillsByCategory: PublicSkillGroup[];
  certifications: PublicCertification[];
  achievements: PublicAchievement[];
  /** ISO timestamp of when this cache entry was computed. */
  generatedAt: string;
};
