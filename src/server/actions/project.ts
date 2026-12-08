"use server";

import { z } from "zod";
import { eq, sql } from "drizzle-orm";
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
import { setProjectSkills } from "./_skill-links";
import { GALLERY_MAX } from "@/lib/upload-limits";
import { deleteUploadedFiles } from "@/server/uploadthing/utapi";

const idSchema = z.uuid();

const unique = { field: "slug", message: "This slug is already used" } as const;

const create = adminAction(
  projectFormSchema,
  async ({ skillIds, ...data }) => {
    const sortOrder = await nextSortOrder(project);
    const id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(project)
        .values({ ...data, sortOrder })
        .returning({ id: project.id });
      await setProjectSkills(tx, row.id, skillIds);
      return row.id;
    });
    return { id };
  },
  { unique },
);

const update = adminAction(
  z.object({ id: idSchema, data: projectFormSchema }),
  async ({ id, data: { skillIds, ...data } }) => {
    await db.transaction(async (tx) => {
      const rows = await tx
        .update(project)
        .set(fillNull(data, ["description", "repoUrl", "liveUrl", "startDate", "endDate"] as const))
        .where(eq(project.id, id))
        .returning({ id: project.id });
      if (rows.length === 0) throw new ActionError("Not found.");
      await setProjectSkills(tx, id, skillIds);
    });
  },
  { unique },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(project)
    .where(eq(project.id, id))
    .returning({ id: project.id, coverKey: project.coverKey, gallery: project.gallery });
  if (rows.length === 0) throw new ActionError("Not found.");
  await deleteUploadedFiles(
    rows.flatMap((r) => [r.coverKey, ...r.gallery.map((g) => g.key)]),
  );
});

const removeCover = adminAction(idSchema, async (id) => {
  const oldKey = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ key: project.coverKey })
      .from(project)
      .where(eq(project.id, id))
      .for("update");
    if (!row) throw new ActionError("Not found.");
    await tx
      .update(project)
      .set({ coverUrl: null, coverKey: null, updatedAt: sql`${project.updatedAt}` })
      .where(eq(project.id, id));
    return row.key;
  });
  await deleteUploadedFiles([oldKey]);
});

const galleryItems = z
  .array(
    z.object({
      key: z.string().min(1).max(512),
      alt: z.string().trim().max(150).optional(),
    }),
  )
  .max(GALLERY_MAX);

const saveGallery = adminAction(
  z.object({ id: idSchema, items: galleryItems }),
  async ({ id, items }) => {
    if (new Set(items.map((i) => i.key)).size !== items.length) {
      throw new ActionError("Duplicate images in the gallery.");
    }
    const removedKeys = await db.transaction(async (tx) => {
      const [row] = await tx
        .select({ gallery: project.gallery })
        .from(project)
        .where(eq(project.id, id))
        .for("update");
      if (!row) throw new ActionError("Not found.");
      const byKey = new Map(row.gallery.map((g) => [g.key, g]));
      const next = items.map((item) => {
        const existing = byKey.get(item.key);
        // Only keys already stored can be kept: no URL can be injected here.
        if (!existing) {
          throw new ActionError("The gallery changed. Refresh and try again.");
        }
        return {
          url: existing.url,
          key: existing.key,
          ...(item.alt ? { alt: item.alt } : {}),
        };
      });
      const kept = new Set(items.map((i) => i.key));
      await tx.update(project).set({ gallery: next, updatedAt: sql`${project.updatedAt}` }).where(eq(project.id, id));
      return row.gallery.map((g) => g.key).filter((k) => !kept.has(k));
    });
    await deleteUploadedFiles(removedKeys);
  },
);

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
export async function removeProjectCover(id: string) {
  return removeCover(id);
}
export async function updateProjectGallery(
  id: string,
  items: { key: string; alt?: string }[],
) {
  return saveGallery({ id, items });
}
