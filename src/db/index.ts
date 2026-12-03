import "server-only";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

const client = new Pool({ connectionString: env.DATABASE_URL });

export const db = drizzle({ client, schema, casing: "snake_case" });
export type DB = typeof db;
