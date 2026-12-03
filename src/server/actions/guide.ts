"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { guideScript, stationEnum } from "@/db/schema";
import {
  guideScriptFormSchema,
  reorderSchema,
  type GuideScriptFormInput,
} from "@/db/validators";
import { ActionError, adminAction, reorderInTransaction } from "./_lib";

const update = adminAction(
  z.object({
    station: z.enum(stationEnum.enumValues),
    data: guideScriptFormSchema,
  }),
  async ({ station, data }) => {
    const rows = await db
      .update(guideScript)
      .set(data)
      .where(eq(guideScript.station, station))
      .returning({ id: guideScript.id });
    if (rows.length === 0) throw new ActionError("Not found.");
  },
);

const reorder = adminAction(reorderSchema, async ({ ids }) => {
  await reorderInTransaction(guideScript, ids, (tx, id, index) =>
    tx
      .update(guideScript)
      .set({ sortOrder: index })
      .where(eq(guideScript.id, id))
      .returning({ id: guideScript.id }),
  );
});

export async function updateGuideScript(
  station: (typeof stationEnum.enumValues)[number],
  input: GuideScriptFormInput,
) {
  return update({ station, data: input });
}

export async function reorderGuideScripts(input: { ids: string[] }) {
  return reorder(input);
}
