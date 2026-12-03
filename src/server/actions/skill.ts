"use server";

import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { skill } from "@/db/schema";
import {
  skillFormSchema,
  reorderSchema,
  type SkillFormInput,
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

const unique = { field: "name", message: "This skill already exists in that category" } as const;

const create = adminAction(
  skillFormSchema,
  async (data) => {
    const [row] = await db
      .insert(skill)
      .values({ ...data, sortOrder: await nextSortOrder(skill) })
      .returning({ id: skill.id });
    return { id: row.id };
  },
  { unique },
);

const update = adminAction(
  z.object({ id: idSchema, data: skillFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(skill)
      .set(fillNull(data, [] as const))
      .where(eq(skill.id, id))
      .returning({ id: skill.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
  { unique },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(skill)
    .where(eq(skill.id, id))
    .returning({ id: skill.id, key: skill.iconKey });
  if (rows.length === 0) throw new ActionError("Not found.");
  await deleteUploadedFiles(rows.map((r) => r.key));
});

const removeFile = adminAction(idSchema, async (id) => {
  const oldKey = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ key: skill.iconKey })
      .from(skill)
      .where(eq(skill.id, id))
      .for("update");
    if (!row) throw new ActionError("Not found.");
    await tx.update(skill).set({ iconUrl: null, iconKey: null, updatedAt: sql`${skill.updatedAt}` }).where(eq(skill.id, id));
    return row.key;
  });
  await deleteUploadedFiles([oldKey]);
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(skill, ids, (tx, id, index) =>
    tx
      .update(skill)
      .set({ sortOrder: index })
      .where(eq(skill.id, id))
      .returning({ id: skill.id }),
  );
});

export async function createSkill(input: SkillFormInput) {
  return create(input);
}
export async function updateSkill(id: string, input: SkillFormInput) {
  return update({ id, data: input });
}
export async function deleteSkill(id: string) {
  return remove(id);
}
export async function reorderSkill(input: { ids: string[] }) {
  return reorder(input);
}
export async function removeSkillIcon(id: string) {
  return removeFile(id);
}
