import "server-only";
import { updateTag } from "next/cache";

/** Single place that expires the public portfolio cache (tagged in Phase 5). */
export function invalidatePortfolio(): void {
  updateTag("portfolio");
}
