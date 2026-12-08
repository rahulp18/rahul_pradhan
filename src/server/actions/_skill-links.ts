import "server-only";
import { eq, inArray } from "drizzle-orm";
import { experienceSkill, projectSkill, skill } from "@/db/schema";
import { ActionError, type Tx } from "./_lib";

/**
 * Replaces an entity's skill links with `skillIds`.
 *
 * Delete-then-insert rather than a diff: the lists are tiny, and it keeps the
 * stored set exactly what the form submitted. Always call inside the same
 * transaction as the row write so a bad id rolls the whole save back.
 */

async function assertSkillsExist(tx: Tx, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const rows = await tx
    .select({ id: skill.id })
    .from(skill)
    .where(inArray(skill.id, ids));
  if (rows.length !== ids.length) {
    throw new ActionError("Some selected skills no longer exist. Refresh and try again.", {
      skillIds: ["One or more selected skills were deleted."],
    });
  }
}

export async function setProjectSkills(
  tx: Tx,
  projectId: string,
  skillIds: string[],
): Promise<void> {
  await assertSkillsExist(tx, skillIds);
  await tx.delete(projectSkill).where(eq(projectSkill.projectId, projectId));
  if (skillIds.length > 0) {
    await tx.insert(projectSkill).values(skillIds.map((skillId) => ({ projectId, skillId })));
  }
}

export async function setExperienceSkills(
  tx: Tx,
  experienceId: string,
  skillIds: string[],
): Promise<void> {
  await assertSkillsExist(tx, skillIds);
  await tx.delete(experienceSkill).where(eq(experienceSkill.experienceId, experienceId));
  if (skillIds.length > 0) {
    await tx
      .insert(experienceSkill)
      .values(skillIds.map((skillId) => ({ experienceId, skillId })));
  }
}
