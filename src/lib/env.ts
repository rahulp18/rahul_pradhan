import "server-only";
import { z } from "zod";

const optional = z.string().min(1).optional();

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
});

if (!parsed.success) {
  const names = [
    ...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "env"))),
  ];
  throw new Error(
    `Invalid or missing environment variable(s): ${names.join(", ")}`,
  );
}

export const env = {
  ...parsed.data,
  hasGithub: Boolean(
    parsed.data.AUTH_GITHUB_ID && parsed.data.AUTH_GITHUB_SECRET,
  ),
  hasGoogle: Boolean(
    parsed.data.AUTH_GOOGLE_ID && parsed.data.AUTH_GOOGLE_SECRET,
  ),
};
