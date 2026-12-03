import "server-only";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

// Reuse the Pool across hot reloads in dev so connections don't leak.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const client =
  globalForDb.pgPool ?? new Pool({ connectionString: env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = client;

// Opt-in (DB_LOG=1): logs SQL text only, never params (they can hold personal data).
const logger =
  process.env.DB_LOG === "1"
    ? { logQuery: (query: string) => console.log("[sql]", query) }
    : false;

export const db = drizzle({ client, schema, casing: "snake_case", logger });
export type DB = typeof db;
