import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith("postgres"), {
      message: "must start with 'postgres'",
    }),
});

const parsed = schema.safeParse({ DATABASE_URL: process.env.DATABASE_URL });

if (!parsed.success) {
  const names = [
    ...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "env"))),
  ];
  throw new Error(
    `Invalid or missing environment variable(s): ${names.join(", ")}`,
  );
}

export const env = parsed.data;
