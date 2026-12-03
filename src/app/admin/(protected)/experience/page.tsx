import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listExperience } from "@/server/admin/queries";
import { deleteExperience, reorderExperience } from "@/server/actions/experience";
import { formatRange } from "@/lib/format";

export default function ExperienceListPage() {
  return (
    <>
      <PageHeader
        title="Experience"
        description="Roles you have held. Drag to reorder."
        action={<AddButton href="/admin/experience/new" label="Add experience" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listExperience();
  return (
    <EntityList
      basePath="/admin/experience"
      noun="experience"
      reorder={reorderExperience}
      remove={deleteExperience}
      rows={items.map((r) => ({
        id: r.id,
        name: `${r.role} at ${r.company}`,
        primary: `${r.role} · ${r.company}`,
        secondary: formatRange(r.startDate, r.endDate),
      }))}
    />
  );
}
