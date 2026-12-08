import "server-only";
import { z } from "zod";
import { DEFAULT_ASSISTANT_MODEL, isAssistantModelId } from "./assistant-models";

const optional = z.string().min(1).optional();

/** Optional positive integer from an env string, falling back to `fallback`. */
const count = (fallback: number) =>
  z.coerce.number().int().positive().optional().default(fallback);

const schema = z
  .object({
    DATABASE_URL: z
      .string()
      .min(1)
      .refine((v) => v.startsWith("postgres"), {
        message: "must start with 'postgres'",
      }),
    AUTH_SECRET: z.string().min(32),
    UPLOADTHING_TOKEN: z.string().min(1),
    ADMIN_EMAIL: z.email().transform((v) => v.trim().toLowerCase()),
    SITE_URL: z
      .url()
      .transform((v) => v.replace(/\/+$/, ""))
      .optional(),
    AUTH_GITHUB_ID: optional,
    AUTH_GITHUB_SECRET: optional,
    AUTH_GOOGLE_ID: optional,
    AUTH_GOOGLE_SECRET: optional,

    // ---- AI assistant (Phase 16) ----
    // Optional as a pair: with neither set the assistant switches itself off
    // and the rest of the site behaves exactly as before.
    OPENROUTER_API_KEY: optional,
    CHAT_IP_SALT: z.string().min(32).optional(),
    ASSISTANT_DEFAULT_MODEL: z
      .string()
      .optional()
      .refine((v) => v === undefined || isAssistantModelId(v), {
        message: "must be one of the ids in src/lib/assistant-models.ts",
      }),
    ASSISTANT_RATE_PER_MINUTE: count(6),
    ASSISTANT_RATE_PER_DAY: count(40),
    ASSISTANT_GLOBAL_DAILY_CAP: count(1000),
  })
  .superRefine((v, ctx) => {
    const pairs = [
      ["AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET"],
      ["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"],
    ] as const;
    let full = 0;
    for (const [id, secret] of pairs) {
      const hasId = Boolean(v[id]);
      const hasSecret = Boolean(v[secret]);
      if (hasId && hasSecret) full += 1;
      else if (hasId !== hasSecret) {
        ctx.addIssue({
          code: "custom",
          path: [hasId ? secret : id],
          message: `${id} and ${secret} must be set together`,
        });
      }
    }
    if (full === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_GITHUB_ID"],
        message: "at least one full OAuth pair (GitHub or Google) is required",
      });
    }
    // Rate limiting hashes the visitor's IP rather than storing it, so the key
    // is useless without the salt: refuse the half-configured state instead of
    // quietly answering chat requests with no limit in front of them.
    if (v.OPENROUTER_API_KEY && !v.CHAT_IP_SALT) {
      ctx.addIssue({
        code: "custom",
        path: ["CHAT_IP_SALT"],
        message: "required when OPENROUTER_API_KEY is set (32+ chars)",
      });
    }
    if (v.ASSISTANT_RATE_PER_MINUTE > v.ASSISTANT_RATE_PER_DAY) {
      ctx.addIssue({
        code: "custom",
        path: ["ASSISTANT_RATE_PER_MINUTE"],
        message: "must not exceed ASSISTANT_RATE_PER_DAY",
      });
    }
  });

const parsed = schema.safeParse({
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  UPLOADTHING_TOKEN: process.env.UPLOADTHING_TOKEN,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  SITE_URL: process.env.SITE_URL || undefined,
  AUTH_GITHUB_ID: process.env.AUTH_GITHUB_ID || undefined,
  AUTH_GITHUB_SECRET: process.env.AUTH_GITHUB_SECRET || undefined,
  AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID || undefined,
  AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET || undefined,
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || undefined,
  CHAT_IP_SALT: process.env.CHAT_IP_SALT || undefined,
  ASSISTANT_DEFAULT_MODEL: process.env.ASSISTANT_DEFAULT_MODEL || undefined,
  ASSISTANT_RATE_PER_MINUTE: process.env.ASSISTANT_RATE_PER_MINUTE || undefined,
  ASSISTANT_RATE_PER_DAY: process.env.ASSISTANT_RATE_PER_DAY || undefined,
  ASSISTANT_GLOBAL_DAILY_CAP: process.env.ASSISTANT_GLOBAL_DAILY_CAP || undefined,
});

if (!parsed.success) {
  const names = [
    ...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "env"))),
  ];
  throw new Error(
    `Invalid or missing environment variable(s): ${names.join(", ")}`,
  );
}

const assistantModel = parsed.data.ASSISTANT_DEFAULT_MODEL;

export const env = {
  ...parsed.data,
  hasGithub: Boolean(
    parsed.data.AUTH_GITHUB_ID && parsed.data.AUTH_GITHUB_SECRET,
  ),
  hasGoogle: Boolean(
    parsed.data.AUTH_GOOGLE_ID && parsed.data.AUTH_GOOGLE_SECRET,
  ),
  /** The AI assistant renders and answers only when this is true. */
  hasAssistant: Boolean(parsed.data.OPENROUTER_API_KEY && parsed.data.CHAT_IP_SALT),
  /** Narrowed by the refine above, so the id is always in the allowlist. */
  assistantDefaultModel: isAssistantModelId(assistantModel)
    ? assistantModel
    : DEFAULT_ASSISTANT_MODEL,
};
