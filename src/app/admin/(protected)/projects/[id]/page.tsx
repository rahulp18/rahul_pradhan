import { ProjectUploads } from "@/components/admin/uploads/entity-uploads";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { ProjectForm } from "@/components/admin/forms/project-form";
import { projectDefaults } from "@/lib/admin-defaults";
import { getProject, listSkillOptions } from "@/server/admin/queries";
import { deleteProject } from "@/server/actions/project";

export default function EditProjectPage({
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
  const [row, skillOptions] = await Promise.all([getProject(id), listSkillOptions()]);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit project"
        action={
          <DeleteButton
            name={row.title}
            onDelete={deleteProject.bind(null, id)}
            redirectTo="/admin/projects"
          />
        }
      />
      <ProjectForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={projectDefaults(row)}
        skillOptions={skillOptions}
      />
      <ProjectUploads id={id} coverUrl={row.coverUrl} gallery={row.gallery} />
    </>
  );
}
