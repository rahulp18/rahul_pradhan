import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const skillCategoryEnum = pgEnum("skill_category", [
  "language",
  "frontend",
  "backend",
  "database",
  "devops",
  "cloud",
  "tools",
  "other",
]);
export const employmentTypeEnum = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "freelance",
]);

export type SkillCategory = (typeof skillCategoryEnum.enumValues)[number];
export type EmploymentType = (typeof employmentTypeEnum.enumValues)[number];

export type Socials = {
  github?: string;
  linkedin?: string;
  twitter?: string;
  website?: string;
  [k: string]: string | undefined;
};
export type GalleryImage = { url: string; key: string; alt?: string };

const emptyTextArray = sql`'{}'::text[]`;

export const profile = pgTable(
  "profile",
  {
    id: integer().primaryKey().default(1),
    fullName: varchar({ length: 120 }).notNull(),
    headline: varchar({ length: 200 }).notNull(),
    bio: text().notNull(),
    location: varchar({ length: 120 }),
    email: varchar({ length: 200 }).notNull(),
    phone: varchar({ length: 40 }),
    avatarUrl: text(),
    avatarKey: text(),
    resumeUrl: text(),
    resumeKey: text(),
    socials: jsonb().$type<Socials>().notNull().default({}),
    availableForWork: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [check("profile_singleton", sql`${t.id} = 1`)],
);

export const experience = pgTable(
  "experience",
  {
    id: uuid().primaryKey().defaultRandom(),
    company: varchar({ length: 150 }).notNull(),
    role: varchar({ length: 150 }).notNull(),
    employmentType: employmentTypeEnum().notNull().default("full_time"),
    location: varchar({ length: 120 }),
    isRemote: boolean().notNull().default(false),
    companyUrl: text(),
    logoUrl: text(),
    logoKey: text(),
    startDate: date({ mode: "string" }).notNull(),
    endDate: date({ mode: "string" }),
    description: text(),
    highlights: text().array().notNull().default(emptyTextArray),
    techStack: text().array().notNull().default(emptyTextArray),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [index("experience_sort_order_idx").on(t.sortOrder)],
);

export const education = pgTable(
  "education",
  {
    id: uuid().primaryKey().defaultRandom(),
    institution: varchar({ length: 200 }).notNull(),
    degree: varchar({ length: 150 }).notNull(),
    fieldOfStudy: varchar({ length: 150 }),
    location: varchar({ length: 120 }),
    logoUrl: text(),
    logoKey: text(),
    startDate: date({ mode: "string" }).notNull(),
    endDate: date({ mode: "string" }),
    grade: varchar({ length: 50 }),
    description: text(),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [index("education_sort_order_idx").on(t.sortOrder)],
);

export const project = pgTable(
  "project",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: varchar({ length: 150 }).notNull(),
    slug: varchar({ length: 160 }).notNull().unique(),
    summary: varchar({ length: 300 }).notNull(),
    description: text(),
    coverUrl: text(),
    coverKey: text(),
    gallery: jsonb().$type<GalleryImage[]>().notNull().default([]),
    techStack: text().array().notNull().default(emptyTextArray),
    repoUrl: text(),
    liveUrl: text(),
    featured: boolean().notNull().default(false),
    startDate: date({ mode: "string" }),
    endDate: date({ mode: "string" }),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("project_sort_order_idx").on(t.sortOrder),
    index("project_featured_idx").on(t.featured),
  ],
);

export const skill = pgTable(
  "skill",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: varchar({ length: 80 }).notNull(),
    category: skillCategoryEnum().notNull(),
    level: integer().notNull().default(3),
    iconUrl: text(),
    iconKey: text(),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [
    check("skill_level_range", sql`${t.level} BETWEEN 1 AND 5`),
    unique("skill_name_category_unique").on(t.name, t.category),
  ],
);

/**
 * Links a project to skills from the `skill` table.
 *
 * This is the canonical, deduplicated capability list for a project; the
 * free-text `project.techStack` stays for tags that are not tracked skills.
 * Both sides cascade: deleting a project or a skill clears its links.
 */
export const projectSkill = pgTable(
  "project_skill",
  {
    projectId: uuid()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    skillId: uuid()
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.skillId] }),
    index("project_skill_skill_id_idx").on(t.skillId),
  ],
);

/** Links an experience (company/role) to skills. See `projectSkill`. */
export const experienceSkill = pgTable(
  "experience_skill",
  {
    experienceId: uuid()
      .notNull()
      .references(() => experience.id, { onDelete: "cascade" }),
    skillId: uuid()
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.experienceId, t.skillId] }),
    index("experience_skill_skill_id_idx").on(t.skillId),
  ],
);

export const certification = pgTable("certification", {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: 200 }).notNull(),
  issuer: varchar({ length: 150 }).notNull(),
  issueDate: date({ mode: "string" }),
  expiryDate: date({ mode: "string" }),
  credentialId: varchar({ length: 150 }),
  credentialUrl: text(),
  sortOrder: integer().notNull().default(0),
  ...timestamps,
});

export const achievement = pgTable("achievement", {
  id: uuid().primaryKey().defaultRandom(),
  title: varchar({ length: 200 }).notNull(),
  description: text(),
  date: date({ mode: "string" }),
  url: text(),
  sortOrder: integer().notNull().default(0),
  ...timestamps,
});

// ---- AI assistant (Phase 16) ----

export const chatRateScopeEnum = pgEnum("chat_rate_scope", ["ip", "global"]);
export const chatRateBucketEnum = pgEnum("chat_rate_bucket", ["minute", "day"]);

export type ChatRateScope = (typeof chatRateScopeEnum.enumValues)[number];
export type ChatRateBucket = (typeof chatRateBucketEnum.enumValues)[number];

/**
 * Fixed-window counters for the public /api/chat endpoint.
 *
 * Postgres rather than memory: on serverless each instance would keep its own
 * counts and reset on restart, which is no limit at all. One atomic
 * `INSERT ... ON CONFLICT DO UPDATE SET count = count + 1 RETURNING count`
 * per message both increments and reads, so two concurrent requests cannot
 * both read the pre-increment value.
 *
 * `subject` is sha256(ip + CHAT_IP_SALT) for scope "ip", and the literal
 * "global" for scope "global" (the account-wide daily cost cap). Raw visitor
 * IPs are never written here.
 *
 * Rows are disposable: a sweep deletes anything older than 48h.
 */
export const chatRateLimit = pgTable(
  "chat_rate_limit",
  {
    scope: chatRateScopeEnum().notNull(),
    /** sha256 hex digest, or "global". */
    subject: varchar({ length: 64 }).notNull(),
    bucket: chatRateBucketEnum().notNull(),
    /** Start of the window, truncated to the bucket size. */
    windowStart: timestamp({ withTimezone: true }).notNull(),
    count: integer().notNull().default(0),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.scope, t.subject, t.bucket, t.windowStart] }),
    // Supports the sweep that drops expired windows.
    index("chat_rate_limit_window_start_idx").on(t.windowStart),
    check("chat_rate_limit_count_non_negative", sql`${t.count} >= 0`),
  ],
);

export type Profile = typeof profile.$inferSelect;
export type NewProfile = typeof profile.$inferInsert;
export type Experience = typeof experience.$inferSelect;
export type NewExperience = typeof experience.$inferInsert;
export type Education = typeof education.$inferSelect;
export type NewEducation = typeof education.$inferInsert;
export type Project = typeof project.$inferSelect;
export type NewProject = typeof project.$inferInsert;
export type Skill = typeof skill.$inferSelect;
export type NewSkill = typeof skill.$inferInsert;
export type ProjectSkill = typeof projectSkill.$inferSelect;
export type NewProjectSkill = typeof projectSkill.$inferInsert;
export type ExperienceSkill = typeof experienceSkill.$inferSelect;
export type NewExperienceSkill = typeof experienceSkill.$inferInsert;
export type Certification = typeof certification.$inferSelect;
export type NewCertification = typeof certification.$inferInsert;
export type Achievement = typeof achievement.$inferSelect;
export type NewAchievement = typeof achievement.$inferInsert;
export type ChatRateLimit = typeof chatRateLimit.$inferSelect;
export type NewChatRateLimit = typeof chatRateLimit.$inferInsert;

// ---- Auth.js ----
// Column keys must match @auth/drizzle-adapter exactly; snake_case casing maps them to DB columns.

export const users = pgTable("user", {
  id: text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text(),
  email: text().unique(),
  emailVerified: timestamp({ mode: "date", withTimezone: true }),
  image: text(),
});

export const accounts = pgTable(
  "account",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text().notNull(),
    provider: text().notNull(),
    providerAccountId: text().notNull(),
    refresh_token: text(),
    access_token: text(),
    expires_at: integer(),
    token_type: text(),
    scope: text(),
    id_token: text(),
    session_state: text(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("session", {
  sessionToken: text().primaryKey(),
  userId: text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp({ mode: "date", withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_token",
  {
    identifier: text().notNull(),
    token: text().notNull(),
    expires: timestamp({ mode: "date", withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

export type DbUser = typeof users.$inferSelect;
export type DbSession = typeof sessions.$inferSelect;
