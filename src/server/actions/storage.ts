"use server";

import { z } from "zod";
import { adminAction } from "./_lib";
import { computeStorage } from "@/server/uploadthing/orphans";
import { utapi } from "@/server/uploadthing/utapi";

const run = adminAction(z.object({}), async () => {
  // Recomputed on the server: a client-supplied list is never trusted.
  const { orphans } = await computeStorage();
  if (orphans.length === 0) return { deleted: 0 };
  const res = await utapi.deleteFiles(orphans.map((o) => o.key));
  return { deleted: res.deletedCount };
});

export async function deleteOrphanedFiles() {
  return run({});
}
