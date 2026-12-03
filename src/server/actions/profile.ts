"use server";

import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { profile } from "@/db/schema";
import { profileFormSchema, type ProfileFormInput } from "@/db/validators";
import { ActionError, adminAction, fillNull } from "./_lib";
import { deleteUploadedFiles } from "@/server/uploadthing/utapi";

const save = adminAction(profileFormSchema, async (data) => {
  // Image columns (avatar/resume) are owned by Phase 4 and never written here.
  const values = fillNull(data, ["location", "phone"] as const);
  await db
    .insert(profile)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: profile.id, set: values });
});

export async function saveProfile(input: ProfileFormInput) {
  return save(input);
}

const removeFile = adminAction(
  z.object({ field: z.enum(["avatar", "resume"]) }),
  async ({ field }) => {
    const oldKey = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ avatarKey: profile.avatarKey, resumeKey: profile.resumeKey })
        .from(profile)
        .where(eq(profile.id, 1))
        .for("update");
      if (!row) throw new ActionError("Profile not found.");
      await tx
        .update(profile)
        .set(
          field === "avatar"
            ? { avatarUrl: null, avatarKey: null, updatedAt: sql`${profile.updatedAt}` }
            : { resumeUrl: null, resumeKey: null, updatedAt: sql`${profile.updatedAt}` },
        )
        .where(eq(profile.id, 1));
      return field === "avatar" ? row.avatarKey : row.resumeKey;
    });
    await deleteUploadedFiles([oldKey]);
  },
);

export async function removeProfileFile(input: { field: "avatar" | "resume" }) {
  return removeFile(input);
}
