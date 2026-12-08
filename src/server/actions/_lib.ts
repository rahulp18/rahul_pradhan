import "server-only";
import { z } from "zod";
import { sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { unstable_rethrow } from "next/navigation";
import { db, type DB } from "@/db";
import { requireAdmin, UnauthorizedError } from "@/server/auth/guards";
import { invalidatePortfolio } from "@/server/cache";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/** Throw inside a handler to return a friendly error (rolls back transactions). */
export class ActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ActionError";
  }
}

export type UniqueViolation = { field: string; message: string };

function pgCode(err: unknown): string | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  const e = err as { code?: unknown; cause?: unknown };
  if (typeof e.code === "string") return e.code;
  return pgCode(e.cause);
}

function collectFieldErrors(issues: z.core.$ZodIssue[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const path = issue.path.map(String);
    // id-bearing actions validate `{ id, data }`; form fields live under `data`.
    if (path[0] === "data") path.shift();
    const key = path.join(".") || "_form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/**
 * Wraps a mutation: requireAdmin -> zod validation -> handler -> cache
 * invalidation. Never trust the client: every argument goes through `schema`.
 */
export function adminAction<S extends z.ZodType, T = undefined>(
  schema: S,
  handler: (data: z.output<S>) => Promise<T>,
  options: { unique?: UniqueViolation } = {},
): (input: z.input<S>) => Promise<ActionResult<T>> {
  return async (input) => {
    try {
      await requireAdmin();
      const parsed = schema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          error: "Please fix the highlighted fields.",
          fieldErrors: collectFieldErrors(parsed.error.issues),
        };
      }
      const data = await handler(parsed.data);
      invalidatePortfolio();
      return { ok: true, data };
    } catch (err) {
      unstable_rethrow(err);
      if (err instanceof UnauthorizedError) {
        return {
          ok: false,
          error: "Your session has expired. Please sign in again.",
        };
      }
      if (err instanceof ActionError) {
        return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
      }
      if (pgCode(err) === "23505") {
        const u = options.unique;
        return {
          ok: false,
          error: u?.message ?? "That value is already in use.",
          fieldErrors: u ? { [u.field]: [u.message] } : undefined,
        };
      }
      console.error("Server action failed:", err instanceof Error ? err.message : "unknown error");
      return { ok: false, error: "Something went wrong. Please try again." };
    }
  };
}

/** Next sort position: coalesce(max(sort_order), -1) + 1. */
export async function nextSortOrder(
  table: PgTable & { sortOrder: PgColumn },
): Promise<number> {
  const [row] = await db
    .select({ next: sql<number>`coalesce(max(${table.sortOrder}), -1) + 1` })
    .from(table);
  return Number(row?.next ?? 0);
}

export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/**
 * Sets sortOrder = index for each id in one transaction. `update` must return
 * the updated rows; any id that matches nothing aborts the whole reorder.
 */
export async function reorderInTransaction(
  table: PgTable,
  ids: string[],
  update: (tx: Tx, id: string, index: number) => Promise<unknown[]>,
): Promise<void> {
  if (new Set(ids).size !== ids.length) {
    throw new ActionError("Duplicate items in the new order.");
  }
  await db.transaction(async (tx) => {
    const [total] = await tx.select({ n: sql<number>`count(*)` }).from(table);
    if (Number(total?.n ?? 0) !== ids.length) {
      throw new ActionError("The list changed. Refresh and try again.");
    }
    for (const [index, id] of ids.entries()) {
      const rows = await update(tx, id, index);
      if (rows.length !== 1) {
        throw new ActionError("Some items no longer exist. Refresh and try again.");
      }
    }
  });
}

/** Replace missing optional keys with null so updates can clear columns. */
export function fillNull<T extends object, K extends keyof T>(
  data: T,
  keys: readonly K[],
): Omit<T, K> & { [P in K]-?: Exclude<T[P], undefined> | null } {
  const out: Record<string, unknown> = { ...(data as Record<string, unknown>) };
  for (const k of keys) out[k as string] = data[k] ?? null;
  return out as Omit<T, K> & { [P in K]-?: Exclude<T[P], undefined> | null };
}
