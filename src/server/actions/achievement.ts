"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { achievement } from "@/db/schema";
import {
  achievementFormSchema,
  reorderSchema,
  type AchievementFormInput,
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
  achievementFormSchema,
  async (data) => {
    const [row] = await db
      .insert(achievement)
      .values({ ...data, sortOrder: await nextSortOrder(achievement) })
      .returning({ id: achievement.id });
    return { id: row.id };
  },
);

const update = adminAction(
  z.object({ id: idSchema, data: achievementFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(achievement)
      .set(fillNull(data, ["description", "date", "url"] as const))
      .where(eq(achievement.id, id))
      .returning({ id: achievement.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(achievement)
    .where(eq(achievement.id, id))
    .returning({ id: achievement.id });
  if (rows.length === 0) throw new ActionError("Not found.");
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(achievement, ids, (tx, id, index) =>
    tx
      .update(achievement)
      .set({ sortOrder: index })
      .where(eq(achievement.id, id))
      .returning({ id: achievement.id }),
  );
});

export async function createAchievement(input: AchievementFormInput) {
  return create(input);
}
export async function updateAchievement(id: string, input: AchievementFormInput) {
  return update({ id, data: input });
}
export async function deleteAchievement(id: string) {
  return remove(id);
}
export async function reorderAchievement(input: { ids: string[] }) {
  return reorder(input);
}
