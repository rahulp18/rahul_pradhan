"use server";

import { z } from "zod";
import { adminAction } from "./_lib";

// adminAction already calls invalidatePortfolio() after a successful handler.
const run = adminAction(z.object({}), async () => ({
  refreshedAt: new Date().toISOString(),
}));

export async function refreshPublicCache() {
  return run({});
}
