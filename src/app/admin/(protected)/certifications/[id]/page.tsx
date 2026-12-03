import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { CertificationForm } from "@/components/admin/forms/certification-form";
import { certificationDefaults } from "@/lib/admin-defaults";
import { getCertification } from "@/server/admin/queries";
import { deleteCertification } from "@/server/actions/certification";

export default function EditCertificationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const row = await getCertification(id);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit certification"
        action={
          <DeleteButton
            name={row.name}
            onDelete={deleteCertification.bind(null, id)}
            redirectTo="/admin/certifications"
          />
        }
      />
      <CertificationForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={certificationDefaults(row)}
        
      />
    </>
  );
}
