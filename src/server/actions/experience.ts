"use server";

import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { experience } from "@/db/schema";
import {
  experienceFormSchema,
  reorderSchema,
  type ExperienceFormInput,
} from "@/db/validators";
import {
  ActionError,
  adminAction,
  fillNull,
  nextSortOrder,
  reorderInTransaction,
} from "./_lib";
import { setExperienceSkills } from "./_skill-links";
import { deleteUploadedFiles } from "@/server/uploadthing/utapi";

const idSchema = z.uuid();

const create = adminAction(
  experienceFormSchema,
  async ({ skillIds, ...data }) => {
    const sortOrder = await nextSortOrder(experience);
    const id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(experience)
        .values({ ...data, sortOrder })
        .returning({ id: experience.id });
      await setExperienceSkills(tx, row.id, skillIds);
      return row.id;
    });
    return { id };
  },
);

const update = adminAction(
  z.object({ id: idSchema, data: experienceFormSchema }),
  async ({ id, data: { skillIds, ...data } }) => {
    await db.transaction(async (tx) => {
      const rows = await tx
        .update(experience)
        .set(fillNull(data, ["location", "companyUrl", "endDate", "description"] as const))
        .where(eq(experience.id, id))
        .returning({ id: experience.id });
      if (rows.length === 0) throw new ActionError("Not found.");
      await setExperienceSkills(tx, id, skillIds);
    });
  },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(experience)
    .where(eq(experience.id, id))
    .returning({ id: experience.id, key: experience.logoKey });
  if (rows.length === 0) throw new ActionError("Not found.");
  await deleteUploadedFiles(rows.map((r) => r.key));
});

const removeFile = adminAction(idSchema, async (id) => {
  const oldKey = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ key: experience.logoKey })
      .from(experience)
      .where(eq(experience.id, id))
      .for("update");
    if (!row) throw new ActionError("Not found.");
    await tx.update(experience).set({ logoUrl: null, logoKey: null, updatedAt: sql`${experience.updatedAt}` }).where(eq(experience.id, id));
    return row.key;
  });
  await deleteUploadedFiles([oldKey]);
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(experience, ids, (tx, id, index) =>
    tx
      .update(experience)
      .set({ sortOrder: index })
      .where(eq(experience.id, id))
      .returning({ id: experience.id }),
  );
});

export async function createExperience(input: ExperienceFormInput) {
  return create(input);
}
export async function updateExperience(id: string, input: ExperienceFormInput) {
  return update({ id, data: input });
}
export async function deleteExperience(id: string) {
  return remove(id);
}
export async function reorderExperience(input: { ids: string[] }) {
  return reorder(input);
}
export async function removeExperienceLogo(id: string) {
  return removeFile(id);
}
