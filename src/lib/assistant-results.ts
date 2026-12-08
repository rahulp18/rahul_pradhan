/**
 * Shapes the assistant's tools return.
 *
 * No `server-only` and no imports from `@/db` or `@/server`: the chat UI is a
 * client component and renders these, so the types have to cross that line.
 * They are deliberately *lean* - only the fields a card actually draws. Tool
 * output is replayed back into the model's context on the next step, so every
 * field carried here is paid for twice, in tokens and in bandwidth.
 */

export type AssistantProjectCard = {
  slug: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  tech: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
  /** Pre-formatted, e.g. "Jan 2024 – Present". Empty when undated. */
  period: string;
};

export type AssistantProjectDetail = AssistantProjectCard & {
  description: string | null;
  gallery: { url: string; alt: string }[];
};

export type AssistantSkill = {
  name: string;
  /** 1-5, as the owner rated it. */
  level: number;
  iconUrl: string | null;
};

export type AssistantSkillGroup = {
  category: string;
  label: string;
  skills: AssistantSkill[];
};

export type AssistantExperienceEntry = {
  id: string;
  company: string;
  role: string;
  employmentType: string;
  location: string | null;
  isRemote: boolean;
  companyUrl: string | null;
  logoUrl: string | null;
  /** Pre-formatted, e.g. "Mar 2023 – Present". */
  period: string;
  /** Pre-formatted, e.g. "1 yr 9 mos". */
  duration: string;
  highlights: string[];
  tech: string[];
};

export type AssistantEducationEntry = {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  location: string | null;
  logoUrl: string | null;
  period: string;
  grade: string | null;
};

export type AssistantCredential = {
  id: string;
  /** Certification name or achievement title. */
  title: string;
  /** Issuer for a certification; null for an achievement. */
  issuer: string | null;
  date: string;
  url: string | null;
  kind: "certification" | "achievement";
};

export type AssistantContactCard = {
  name: string;
  email: string;
  location: string | null;
  resumeUrl: string | null;
  socials: { label: string; url: string }[];
  availableForWork: boolean;
};

/** One match from `searchPortfolio`, with a link into the page it came from. */
export type AssistantSearchHit = {
  section: "about" | "projects" | "experience" | "skills" | "education" | "credentials";
  title: string;
  snippet: string;
  /** In-page anchor or project URL. */
  href: string;
};

export type AssistantProjectList = { projects: AssistantProjectCard[]; total: number };
export type AssistantSkillList = { groups: AssistantSkillGroup[]; total: number };
export type AssistantExperienceList = { experiences: AssistantExperienceEntry[] };
export type AssistantEducationList = {
  education: AssistantEducationEntry[];
  credentials: AssistantCredential[];
};
export type AssistantSearchResults = { query: string; hits: AssistantSearchHit[] };

/** Returned instead of a payload when a lookup finds nothing. */
export type AssistantNotFound = { notFound: true; message: string };

export function isAssistantNotFound(value: unknown): value is AssistantNotFound {
  return typeof value === "object" && value !== null && "notFound" in value;
}
