import "server-only";
import { env } from "@/lib/env";

const FALLBACK = "http://localhost:3000";
let warned = false;

/** Absolute site origin (no trailing slash). Never throws, so a missing value can't break `next build`. */
export function getSiteUrl(): string {
  if (env.SITE_URL) return env.SITE_URL;
  if (process.env.NODE_ENV === "production") {
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
    if (!warned) {
      warned = true;
      console.warn("SITE_URL is not set; falling back to http://localhost:3000 for canonical URLs.");
    }
  }
  return FALLBACK;
}
