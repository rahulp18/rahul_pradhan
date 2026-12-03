import { LogoUpload } from "@/components/admin/uploads/entity-uploads";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { EducationForm } from "@/components/admin/forms/education-form";
import { educationDefaults } from "@/lib/admin-defaults";
import { getEducation } from "@/server/admin/queries";
import { deleteEducation } from "@/server/actions/education";

export default function EditEducationPage({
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
  const row = await getEducation(id);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit education entry"
        action={
          <DeleteButton
            name={row.degree}
            onDelete={deleteEducation.bind(null, id)}
            redirectTo="/admin/education"
          />
        }
      />
      <EducationForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={educationDefaults(row)}
      />
      <LogoUpload entity="education" id={id} url={row.logoUrl} />
    </>
  );
}
