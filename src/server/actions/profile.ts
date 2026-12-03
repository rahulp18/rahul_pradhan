"use server";

import { db } from "@/db";
import { profile } from "@/db/schema";
import { profileFormSchema, type ProfileFormInput } from "@/db/validators";
import { adminAction, fillNull } from "./_lib";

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
