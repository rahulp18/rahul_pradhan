import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listEducation } from "@/server/admin/queries";
import { deleteEducation, reorderEducation } from "@/server/actions/education";
import { formatRange } from "@/lib/format";

export default function EducationListPage() {
  return (
    <>
      <PageHeader
        title="Education"
        description="Schools and degrees. Drag to reorder."
        action={<AddButton href="/admin/education/new" label="Add education" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listEducation();
  return (
    <EntityList
      basePath="/admin/education"
      noun="education entry"
      reorder={reorderEducation}
      remove={deleteEducation}
      rows={items.map((r) => ({
        id: r.id,
        name: `${r.degree} at ${r.institution}`,
        primary: `${r.degree} · ${r.institution}`,
        secondary: formatRange(r.startDate, r.endDate),
      }))}
    />
  );
}
