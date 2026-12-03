import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/forms/project-form";
import { emptyProject } from "@/lib/admin-defaults";

export default function NewProjectPage() {
  return (
    <>
      <PageHeader title="Add project" />
      <ProjectForm defaultValues={emptyProject} />
      <SaveFirst what="images" />
    </>
  );
}
