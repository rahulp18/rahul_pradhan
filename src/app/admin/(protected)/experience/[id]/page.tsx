import { LogoUpload } from "@/components/admin/uploads/entity-uploads";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { ExperienceForm } from "@/components/admin/forms/experience-form";
import { experienceDefaults } from "@/lib/admin-defaults";
import { getExperience, listSkillOptions } from "@/server/admin/queries";
import { deleteExperience } from "@/server/actions/experience";

export default function EditExperiencePage({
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
  const [row, skillOptions] = await Promise.all([getExperience(id), listSkillOptions()]);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit experience"
        action={
          <DeleteButton
            name={row.role}
            onDelete={deleteExperience.bind(null, id)}
            redirectTo="/admin/experience"
          />
        }
      />
      <ExperienceForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={experienceDefaults(row)}
        skillOptions={skillOptions}
      />
      <LogoUpload entity="experience" id={id} url={row.logoUrl} />
    </>
  );
}
