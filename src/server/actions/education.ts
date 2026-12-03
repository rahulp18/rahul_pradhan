"use server";

import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { education } from "@/db/schema";
import {
  educationFormSchema,
  reorderSchema,
  type EducationFormInput,
} from "@/db/validators";
import {
  ActionError,
  adminAction,
  fillNull,
  nextSortOrder,
  reorderInTransaction,
} from "./_lib";
import { deleteUploadedFiles } from "@/server/uploadthing/utapi";

const idSchema = z.uuid();

const create = adminAction(
  educationFormSchema,
  async (data) => {
    const [row] = await db
      .insert(education)
      .values({ ...data, sortOrder: await nextSortOrder(education) })
      .returning({ id: education.id });
    return { id: row.id };
  },
);

const update = adminAction(
  z.object({ id: idSchema, data: educationFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(education)
      .set(fillNull(data, ["fieldOfStudy", "location", "endDate", "grade", "description"] as const))
      .where(eq(education.id, id))
      .returning({ id: education.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(education)
    .where(eq(education.id, id))
    .returning({ id: education.id, key: education.logoKey });
  if (rows.length === 0) throw new ActionError("Not found.");
  await deleteUploadedFiles(rows.map((r) => r.key));
});

const removeFile = adminAction(idSchema, async (id) => {
  const oldKey = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ key: education.logoKey })
      .from(education)
      .where(eq(education.id, id))
      .for("update");
    if (!row) throw new ActionError("Not found.");
    await tx.update(education).set({ logoUrl: null, logoKey: null, updatedAt: sql`${education.updatedAt}` }).where(eq(education.id, id));
    return row.key;
  });
  await deleteUploadedFiles([oldKey]);
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(education, ids, (tx, id, index) =>
    tx
      .update(education)
      .set({ sortOrder: index })
      .where(eq(education.id, id))
      .returning({ id: education.id }),
  );
});

export async function createEducation(input: EducationFormInput) {
  return create(input);
}
export async function updateEducation(id: string, input: EducationFormInput) {
  return update({ id, data: input });
}
export async function deleteEducation(id: string) {
  return remove(id);
}
export async function reorderEducation(input: { ids: string[] }) {
  return reorder(input);
}
export async function removeEducationLogo(id: string) {
  return removeFile(id);
}
