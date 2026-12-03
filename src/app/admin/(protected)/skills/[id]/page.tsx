import { SkillIconUpload } from "@/components/admin/uploads/entity-uploads";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { SkillForm } from "@/components/admin/forms/skill-form";
import { skillDefaults } from "@/lib/admin-defaults";
import { getSkill } from "@/server/admin/queries";
import { deleteSkill } from "@/server/actions/skill";

export default function EditSkillPage({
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
  const row = await getSkill(id);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit skill"
        action={
          <DeleteButton
            name={row.name}
            onDelete={deleteSkill.bind(null, id)}
            redirectTo="/admin/skills"
          />
        }
      />
      <SkillForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={skillDefaults(row)}
      />
      <SkillIconUpload id={id} url={row.iconUrl} />
    </>
  );
}
