import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listAchievements } from "@/server/admin/queries";
import { deleteAchievement, reorderAchievement } from "@/server/actions/achievement";
import { formatMonth } from "@/lib/format";

export default function AchievementListPage() {
  return (
    <>
      <PageHeader
        title="Achievements"
        description="Awards and highlights. Drag to reorder."
        action={<AddButton href="/admin/achievements/new" label="Add achievement" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listAchievements();
  return (
    <EntityList
      basePath="/admin/achievements"
      noun="achievement"
      reorder={reorderAchievement}
      remove={deleteAchievement}
      rows={items.map((r) => ({
        id: r.id,
        name: r.title,
        primary: r.title,
        secondary: formatMonth(r.date),
      }))}
    />
  );
}
