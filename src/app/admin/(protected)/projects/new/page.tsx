import { Suspense } from "react";
import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { ProjectForm } from "@/components/admin/forms/project-form";
import { emptyProject } from "@/lib/admin-defaults";
import { listSkillOptions } from "@/server/admin/queries";

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="Add project" />
      {/* The skill picker reads the session, so it renders inside Suspense. */}
      <Suspense fallback={<FormSkeleton />}>
        <Editor />
      </Suspense>
      <SaveFirst what="images" />
    </>
  );
}

async function Editor() {
  const skillOptions = await listSkillOptions();
  return <ProjectForm defaultValues={emptyProject} skillOptions={skillOptions} />;
}
