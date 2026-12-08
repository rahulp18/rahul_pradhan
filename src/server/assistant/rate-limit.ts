import "server-only";
import { createHmac } from "node:crypto";
import { and, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { chatRateLimit, type ChatRateBucket, type ChatRateScope } from "@/db/schema";
import { env } from "@/lib/env";
import { RATE_LIMIT_RETENTION_MS, RATE_LIMIT_SWEEP_CHANCE, rateLimits } from "./config";

/**
 * Per-IP and global rate limiting for the public chat endpoint.
 *
 * Counters live in Postgres, not in memory. On a serverless host each instance
 * would keep its own counts and lose them on restart, which is not a limit at
 * all; Next's own backend guide says as much. One statement per check both
 * increments and reads, so two concurrent requests cannot read the same
 * pre-increment value and both be let through.
 *
 * Raw IP addresses are never stored. The subject is an HMAC keyed on
 * CHAT_IP_SALT, which is also why the env schema refuses an OpenRouter key
 * without that salt.
 */

const GLOBAL_SUBJECT = "global";

export type RateLimitScope = "minute" | "day" | "global";

export type RateLimitVerdict =
  | { ok: true; limit: number; remaining: number; resetAt: Date }
  | { ok: false; scope: RateLimitScope; limit: number; resetAt: Date };

/** The counters a request actually incremented, so a wasted call can hand them back. */
export type RateLimitReceipt = {
  subject: string;
  minuteWindow: Date;
  dayWindow: Date;
}[];

type Key = { scope: ChatRateScope; subject: string; bucket: ChatRateBucket; windowStart: Date };

/**
 * The client's address, or null when the request arrives without one.
 *
 * Which header to believe depends on the host: only a hop you control can be
 * trusted, because a client can send `x-forwarded-for` itself. On Vercel,
 * `x-vercel-forwarded-for` is written by the platform and is the safest, so it
 * is preferred; `x-forwarded-for` is read last and only its leftmost entry.
 * Behind any other proxy, confirm which header that proxy overwrites before
 * trusting this - a spoofable header means a spoofable limit.
 */
export function getClientIp(headers: Headers): string | null {
  const direct = headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip");
  if (direct?.trim()) return normalize(direct);
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0];
  return first?.trim() ? normalize(first) : null;
}

function normalize(value: string): string {
  const trimmed = value.trim().toLowerCase();
  // "::ffff:1.2.3.4" and "1.2.3.4:5678" are the same client as "1.2.3.4".
  const unmapped = trimmed.startsWith("::ffff:") ? trimmed.slice(7) : trimmed;
  const isIpv4WithPort = /^\d+\.\d+\.\d+\.\d+:\d+$/.test(unmapped);
  return isIpv4WithPort ? unmapped.slice(0, unmapped.lastIndexOf(":")) : unmapped;
}

/** Stable, non-reversible identifier for an address. 64 hex chars, matching the column. */
export function hashIp(ip: string): string {
  if (!env.CHAT_IP_SALT) throw new Error("CHAT_IP_SALT is required to rate limit the assistant.");
  return createHmac("sha256", env.CHAT_IP_SALT).update(ip).digest("hex");
}

function floorToMinute(now: Date): Date {
  const d = new Date(now);
  d.setUTCSeconds(0, 0);
  return d;
}

function floorToDay(now: Date): Date {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function endOfMinute(windowStart: Date): Date {
  return new Date(windowStart.getTime() + 60_000);
}

function endOfDay(windowStart: Date): Date {
  return new Date(windowStart.getTime() + 86_400_000);
}

/** Increment and read in one statement. Returns the count *including* this request. */
async function bump(key: Key): Promise<number> {
  const [row] = await db
    .insert(chatRateLimit)
    .values({ ...key, count: 1 })
    .onConflictDoUpdate({
      target: [
        chatRateLimit.scope,
        chatRateLimit.subject,
        chatRateLimit.bucket,
        chatRateLimit.windowStart,
      ],
      set: { count: sql`${chatRateLimit.count} + 1`, updatedAt: new Date() },
    })
    .returning({ count: chatRateLimit.count });
  // `returning` on an upsert always yields the affected row.
  return row?.count ?? Number.MAX_SAFE_INTEGER;
}

/** Hand a count back after a request turned out not to cost anything. Never goes below zero. */
async function unbump(key: Key): Promise<void> {
  await db
    .update(chatRateLimit)
    .set({ count: sql`greatest(${chatRateLimit.count} - 1, 0)` })
    .where(
      and(
        sql`${chatRateLimit.scope} = ${key.scope}`,
        sql`${chatRateLimit.subject} = ${key.subject}`,
        sql`${chatRateLimit.bucket} = ${key.bucket}`,
        sql`${chatRateLimit.windowStart} = ${key.windowStart}`,
      ),
    );
}

/**
 * Checks the three limits in order of how little they cost the visitor to hit.
 *
 * The order matters: a request stopped by the per-minute burst limit never
 * reaches the daily counter, so hammering the endpoint cannot also burn the
 * day's allowance. Returning early is the whole point.
 */
export async function checkRateLimit(
  ip: string,
  now = new Date(),
): Promise<{ verdict: RateLimitVerdict; receipt: RateLimitReceipt }> {
  const subject = hashIp(ip);
  const minuteWindow = floorToMinute(now);
  const dayWindow = floorToDay(now);
  const receipt: RateLimitReceipt = [];

  const minuteCount = await bump({
    scope: "ip",
    subject,
    bucket: "minute",
    windowStart: minuteWindow,
  });
  if (minuteCount > rateLimits.perMinute) {
    return {
      verdict: {
        ok: false,
        scope: "minute",
        limit: rateLimits.perMinute,
        resetAt: endOfMinute(minuteWindow),
      },
      receipt,
    };
  }

  const dayCount = await bump({ scope: "ip", subject, bucket: "day", windowStart: dayWindow });
  if (dayCount > rateLimits.perDay) {
    return {
      verdict: {
        ok: false,
        scope: "day",
        limit: rateLimits.perDay,
        resetAt: endOfDay(dayWindow),
      },
      receipt,
    };
  }

  const globalCount = await bump({
    scope: "global",
    subject: GLOBAL_SUBJECT,
    bucket: "day",
    windowStart: dayWindow,
  });
  if (globalCount > rateLimits.globalPerDay) {
    return {
      verdict: {
        ok: false,
        scope: "global",
        limit: rateLimits.globalPerDay,
        resetAt: endOfDay(dayWindow),
      },
      receipt,
    };
  }

  receipt.push({ subject, minuteWindow, dayWindow });

  // Report whichever window is closest to running out, not simply the daily
  // one. Advertising "34 of 40 left" while the next request is about to be
  // refused by the per-minute burst limit would be a lie the UI then repeats
  // to the visitor; RateLimit-* headers are meant to describe the policy that
  // will actually bite first.
  const minuteRemaining = Math.max(rateLimits.perMinute - minuteCount, 0);
  const dayRemaining = Math.max(rateLimits.perDay - dayCount, 0);
  const tightest =
    minuteRemaining <= dayRemaining
      ? { limit: rateLimits.perMinute, remaining: minuteRemaining, resetAt: endOfMinute(minuteWindow) }
      : { limit: rateLimits.perDay, remaining: dayRemaining, resetAt: endOfDay(dayWindow) };

  return { verdict: { ok: true, ...tightest }, receipt };
}

/**
 * Gives back everything a request consumed.
 *
 * Used when the model provider itself refuses - a busy free endpoint answering
 * 429 or 503 is the house's problem, not the visitor's, so it must not eat
 * their allowance.
 */
export async function refundRateLimit(receipt: RateLimitReceipt): Promise<void> {
  for (const { subject, minuteWindow, dayWindow } of receipt) {
    await Promise.all([
      unbump({ scope: "ip", subject, bucket: "minute", windowStart: minuteWindow }),
      unbump({ scope: "ip", subject, bucket: "day", windowStart: dayWindow }),
      unbump({ scope: "global", subject: GLOBAL_SUBJECT, bucket: "day", windowStart: dayWindow }),
    ]);
  }
}

/**
 * Drops windows that can no longer be consulted.
 *
 * Amortised over requests instead of a cron job: the table is tiny, the delete
 * is indexed, and a scheduled task is one more thing to keep alive.
 */
export async function sweepRateLimits(now = new Date()): Promise<void> {
  if (Math.random() > RATE_LIMIT_SWEEP_CHANCE) return;
  const cutoff = new Date(now.getTime() - RATE_LIMIT_RETENTION_MS);
  await db.delete(chatRateLimit).where(lt(chatRateLimit.windowStart, cutoff));
}
