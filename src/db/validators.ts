import { z } from "zod";
import {
  employmentTypeEnum,
  skillCategoryEnum,
  stationEnum,
} from "./schema";

const str = (max: number) => z.string().trim().min(1).max(max);
const optStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const optText = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));
const optUrl = z
  .union([z.literal(""), z.url()])
  .optional()
  .transform((v) => (v ? v : undefined));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const optDate = z
  .union([z.literal(""), isoDate])
  .optional()
  .transform((v) => (v ? v : undefined));
const sortOrder = z.number().int().default(0);
const textList = z.array(z.string().trim().min(1)).default([]);

type WithRange = { startDate?: string; endDate?: string };
const endAfterStart = (v: WithRange) =>
  !v.startDate || !v.endDate || v.endDate >= v.startDate;
const rangeIssue = {
  message: "End date must be on or after start date",
  path: ["endDate"],
};

const IMAGE_PROFILE = {
  avatarUrl: true,
  avatarKey: true,
  resumeUrl: true,
  resumeKey: true,
} as const;

// ---- Profile ----
export const profileBase = z.object({
  fullName: str(120),
  headline: str(200),
  bio: z.string().trim().min(1),
  location: optStr(120),
  email: z.email().max(200),
  phone: optStr(40),
  avatarUrl: optUrl,
  avatarKey: optText,
  resumeUrl: optUrl,
  resumeKey: optText,
  socials: z.record(z.string(), optUrl).default({}),
  availableForWork: z.boolean().default(false),
});
export const profileSchema = profileBase;
export const profileFormSchema = profileBase.omit(IMAGE_PROFILE).extend({
  socials: z
    .object({
      github: optUrl,
      linkedin: optUrl,
      twitter: optUrl,
      website: optUrl,
    })
    .prefault({}),
});

// ---- Experience ----
export const experienceBase = z.object({
  company: str(150),
  role: str(150),
  employmentType: z.enum(employmentTypeEnum.enumValues).default("full_time"),
  location: optStr(120),
  isRemote: z.boolean().default(false),
  companyUrl: optUrl,
  logoUrl: optUrl,
  logoKey: optText,
  startDate: isoDate,
  endDate: optDate,
  description: optText,
  highlights: textList,
  techStack: textList,
  sortOrder,
});
export const experienceSchema = experienceBase.refine(endAfterStart, rangeIssue);
export const experienceFormSchema = experienceBase
  .omit({ logoUrl: true, logoKey: true, sortOrder: true })
  .refine(endAfterStart, rangeIssue);

// ---- Education ----
export const educationBase = z.object({
  institution: str(200),
  degree: str(150),
  fieldOfStudy: optStr(150),
  location: optStr(120),
  logoUrl: optUrl,
  logoKey: optText,
  startDate: isoDate,
  endDate: optDate,
  grade: optStr(50),
  description: optText,
  sortOrder,
});
export const educationSchema = educationBase.refine(endAfterStart, rangeIssue);
export const educationFormSchema = educationBase
  .omit({ logoUrl: true, logoKey: true, sortOrder: true })
  .refine(endAfterStart, rangeIssue);

// ---- Project ----
export const projectBase = z.object({
  title: str(150),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers, hyphens"),
  summary: str(300),
  description: optText,
  coverUrl: optUrl,
  coverKey: optText,
  gallery: z
    .array(
      z.object({
        url: z.url(),
        key: z.string().min(1),
        alt: z.string().trim().optional(),
      }),
    )
    .default([]),
  techStack: textList,
  repoUrl: optUrl,
  liveUrl: optUrl,
  featured: z.boolean().default(false),
  startDate: optDate,
  endDate: optDate,
  sortOrder,
});
export const projectSchema = projectBase.refine(endAfterStart, rangeIssue);
export const projectFormSchema = projectBase
  .omit({ coverUrl: true, coverKey: true, gallery: true, sortOrder: true })
  .refine(endAfterStart, rangeIssue);

// ---- Skill ----
export const skillBase = z.object({
  name: str(80),
  category: z.enum(skillCategoryEnum.enumValues),
  level: z.number().int().min(1).max(5).default(3),
  iconUrl: optUrl,
  iconKey: optText,
  sortOrder,
});
export const skillSchema = skillBase;
export const skillFormSchema = skillBase.omit({
  iconUrl: true,
  iconKey: true,
  sortOrder: true,
});

// ---- Certification ----
export const certificationBase = z.object({
  name: str(200),
  issuer: str(150),
  issueDate: optDate,
  expiryDate: optDate,
  credentialId: optStr(150),
  credentialUrl: optUrl,
  sortOrder,
});
export const certificationSchema = certificationBase;
export const certificationFormSchema = certificationBase.omit({
  sortOrder: true,
});

// ---- Achievement ----
export const achievementBase = z.object({
  title: str(200),
  description: optText,
  date: optDate,
  url: optUrl,
  sortOrder,
});
export const achievementSchema = achievementBase;
export const achievementFormSchema = achievementBase.omit({ sortOrder: true });

// ---- Guide script ----
export const guideScriptBase = z.object({
  station: z.enum(stationEnum.enumValues),
  title: str(100),
  lines: textList,
  sortOrder,
});
export const guideScriptSchema = guideScriptBase;
export const guideScriptFormSchema = guideScriptBase.omit({
  station: true,
  sortOrder: true,
});

export const reorderSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(500),
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type EducationInput = z.infer<typeof educationSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type SkillInput = z.infer<typeof skillSchema>;
export type CertificationInput = z.infer<typeof certificationSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
export type GuideScriptInput = z.infer<typeof guideScriptSchema>;

export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormValues = z.output<typeof profileFormSchema>;
export type ExperienceFormInput = z.input<typeof experienceFormSchema>;
export type ExperienceFormValues = z.output<typeof experienceFormSchema>;
export type EducationFormInput = z.input<typeof educationFormSchema>;
export type EducationFormValues = z.output<typeof educationFormSchema>;
export type ProjectFormInput = z.input<typeof projectFormSchema>;
export type ProjectFormValues = z.output<typeof projectFormSchema>;
export type SkillFormInput = z.input<typeof skillFormSchema>;
export type SkillFormValues = z.output<typeof skillFormSchema>;
export type CertificationFormInput = z.input<typeof certificationFormSchema>;
export type CertificationFormValues = z.output<typeof certificationFormSchema>;
export type AchievementFormInput = z.input<typeof achievementFormSchema>;
export type AchievementFormValues = z.output<typeof achievementFormSchema>;
export type GuideScriptFormInput = z.input<typeof guideScriptFormSchema>;
export type GuideScriptFormValues = z.output<typeof guideScriptFormSchema>;
export type ReorderInput = z.infer<typeof reorderSchema>;
