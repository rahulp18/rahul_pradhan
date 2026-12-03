import "server-only";

/**
 * Invalidation contract:
 * - Public reads (src/db/queries.ts) are tagged "portfolio".
 * - Server Actions call invalidatePortfolio() (adminAction does this).
 * - Route handlers and UploadThing callbacks call invalidatePortfolioFromRoute().
 * - Nothing else may write content. Out-of-band edits (db:seed, db:studio)
 *   need the admin "Refresh public site cache" button (refreshPublicCache).
 */
import { revalidateTag, updateTag } from "next/cache";

/**
 * Single place that expires the public portfolio cache (tagged in Phase 5).
 * `updateTag` works only inside Server Actions (read-your-own-writes).
 */
export function invalidatePortfolio(): void {
  updateTag("portfolio");
}

/**
 * Same purpose, for places where `updateTag` is not allowed: route handlers and
 * UploadThing callbacks. `expire: 0` expires the tag immediately.
 */
export function invalidatePortfolioFromRoute(): void {
  revalidateTag("portfolio", { expire: 0 });
}
