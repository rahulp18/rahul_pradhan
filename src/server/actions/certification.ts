"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { certification } from "@/db/schema";
import {
  certificationFormSchema,
  reorderSchema,
  type CertificationFormInput,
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
  certificationFormSchema,
  async (data) => {
    const [row] = await db
      .insert(certification)
      .values({ ...data, sortOrder: await nextSortOrder(certification) })
      .returning({ id: certification.id });
    return { id: row.id };
  },
);

const update = adminAction(
  z.object({ id: idSchema, data: certificationFormSchema }),
  async ({ id, data }) => {
    const rows = await db
      .update(certification)
      .set(fillNull(data, ["issueDate", "expiryDate", "credentialId", "credentialUrl"] as const))
      .where(eq(certification.id, id))
      .returning({ id: certification.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
);

const remove = adminAction(idSchema, async (id) => {
  const rows = await db
    .delete(certification)
    .where(eq(certification.id, id))
    .returning({ id: certification.id });
  if (rows.length === 0) throw new ActionError("Not found.");
});

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(certification, ids, (tx, id, index) =>
    tx
      .update(certification)
      .set({ sortOrder: index })
      .where(eq(certification.id, id))
      .returning({ id: certification.id }),
  );
});

export async function createCertification(input: CertificationFormInput) {
  return create(input);
}
export async function updateCertification(id: string, input: CertificationFormInput) {
  return update({ id, data: input });
}
export async function deleteCertification(id: string) {
  return remove(id);
}
export async function reorderCertification(input: { ids: string[] }) {
  return reorder(input);
}
