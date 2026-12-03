"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { project } from "@/db/schema";
import {
  projectFormSchema,
  reorderSchema,
  type ProjectFormInput,
} from "@/db/validators";
import {
  ActionError,
  adminAction,
  fillNull,
  nextSortOrder,
  reorderInTransaction,
} from "./_lib";

const idSchema = z.uuid();

const unique = { field: "slug", message: "This slug is already used" } as const;

const create = adminAction(
  projectFormSchema,
  async (data) => {
    const [row] = await db
      .insert(project)
      .values({ ...data, sortOrder: await nextSortOrder(project) })
      .returning({ id: project.id });
    return { id: row.id };
  },
  { unique },
);

const update = adminAction(
  z.object({ id: idSchema, data: projectFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(project)
      .set(fillNull(data, ["description", "repoUrl", "liveUrl", "startDate", "endDate"] as const))
      .where(eq(project.id, id))
      .returning({ id: project.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
  { unique },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(project)
    .where(eq(project.id, id))
    .returning({ id: project.id });
  if (rows.length === 0) throw new ActionError("Not found.");
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(project, ids, (tx, id, index) =>
    tx
      .update(project)
      .set({ sortOrder: index })
      .where(eq(project.id, id))
      .returning({ id: project.id }),
  );
});

export async function createProject(input: ProjectFormInput) {
  return create(input);
}
export async function updateProject(id: string, input: ProjectFormInput) {
  return update({ id, data: input });
}
export async function deleteProject(id: string) {
  return remove(id);
}
export async function reorderProject(input: { ids: string[] }) {
  return reorder(input);
}
