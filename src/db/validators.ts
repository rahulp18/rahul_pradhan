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

export const profileSchema = z.object({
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
export const profileUpdateSchema = profileSchema.partial();

export const experienceSchema = z
  .object({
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
  })
  .refine(endAfterStart, rangeIssue);
export const educationSchema = z
  .object({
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
  })
  .refine(endAfterStart, rangeIssue);

export const projectSchema = z
  .object({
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
  })
  .refine(endAfterStart, rangeIssue);

export const skillSchema = z.object({
  name: str(80),
  category: z.enum(skillCategoryEnum.enumValues),
  level: z.number().int().min(1).max(5).default(3),
  iconUrl: optUrl,
  iconKey: optText,
  sortOrder,
});

export const certificationSchema = z.object({
  name: str(200),
  issuer: str(150),
  issueDate: optDate,
  expiryDate: optDate,
  credentialId: optStr(150),
  credentialUrl: optUrl,
  sortOrder,
});

export const achievementSchema = z.object({
  title: str(200),
  description: optText,
  date: optDate,
  url: optUrl,
  sortOrder,
});

export const guideScriptSchema = z.object({
  station: z.enum(stationEnum.enumValues),
  title: str(100),
  lines: textList,
  sortOrder,
});

export type ProfileInput = z.infer<typeof profileSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type EducationInput = z.infer<typeof educationSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type SkillInput = z.infer<typeof skillSchema>;
export type CertificationInput = z.infer<typeof certificationSchema>;
export type AchievementInput = z.infer<typeof achievementSchema>;
export type GuideScriptInput = z.infer<typeof guideScriptSchema>;
