"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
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

const idSchema = z.uuid();

const create = adminAction(
  experienceFormSchema,
  async (data) => {
    const [row] = await db
      .insert(experience)
      .values({ ...data, sortOrder: await nextSortOrder(experience) })
      .returning({ id: experience.id });
    return { id: row.id };
  },
);

const update = adminAction(
  z.object({ id: idSchema, data: experienceFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(experience)
      .set(fillNull(data, ["location", "companyUrl", "endDate", "description"] as const))
      .where(eq(experience.id, id))
      .returning({ id: experience.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(experience)
    .where(eq(experience.id, id))
    .returning({ id: experience.id });
  if (rows.length === 0) throw new ActionError("Not found.");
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
