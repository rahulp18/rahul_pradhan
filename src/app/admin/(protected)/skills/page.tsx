import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listSkills } from "@/server/admin/queries";
import { deleteSkill, reorderSkill } from "@/server/actions/skill";
import { SKILL_CATEGORIES } from "@/lib/admin-options";

export default function SkillListPage() {
  return (
    <>
      <PageHeader
        title="Skills"
        description="Skills by category. Drag to reorder."
        action={<AddButton href="/admin/skills/new" label="Add skill" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listSkills();
  return (
    <EntityList
      basePath="/admin/skills"
      noun="skill"
      reorder={reorderSkill}
      remove={deleteSkill}
      rows={items.map((r) => ({
        id: r.id,
        name: r.name,
        primary: r.name,
        secondary: `${SKILL_CATEGORIES.find((c) => c.value === r.category)?.label ?? r.category} · level ${r.level}/5`,
      }))}
    />
  );
}
