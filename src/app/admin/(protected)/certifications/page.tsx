import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { AddButton, EntityList, ListSkeleton } from "@/components/admin/entity-list";
import { listCertifications } from "@/server/admin/queries";
import { deleteCertification, reorderCertification } from "@/server/actions/certification";
import { formatMonth } from "@/lib/format";

export default function CertificationListPage() {
  return (
    <>
      <PageHeader
        title="Certifications"
        description="Certifications and credentials. Drag to reorder."
        action={<AddButton href="/admin/certifications/new" label="Add certification" />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const items = await listCertifications();
  return (
    <EntityList
      basePath="/admin/certifications"
      noun="certification"
      reorder={reorderCertification}
      remove={deleteCertification}
      rows={items.map((r) => ({
        id: r.id,
        name: r.name,
        primary: r.name,
        secondary: [r.issuer, formatMonth(r.issueDate)].filter(Boolean).join(" · "),
      }))}
    />
  );
}
