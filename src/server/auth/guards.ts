import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/auth";
import { env } from "@/lib/env";

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

/**
 * Returns the session only if it belongs to the admin, else null.
 * Re-checks the email against ADMIN_EMAIL (defense in depth).
 * Deduplicated per request via React `cache()`.
 */
export const getAdminSession = cache(async (): Promise<Session | null> => {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  if (!session || !email || email !== env.ADMIN_EMAIL) return null;
  return session;
});

/**
 * For Server Components and layouts: redirects to the login page when there
 * is no admin session.
 */
export async function requireAdminPage(): Promise<Session> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/**
 * For Server Actions and route handlers (Phase 3 actions, Phase 4 upload
 * routes): throws UnauthorizedError when there is no admin session.
 * Every mutating entry point MUST call this.
 */
export async function requireAdmin(): Promise<Session> {
  const session = await getAdminSession();
  if (!session) throw new UnauthorizedError();
  return session;
}
