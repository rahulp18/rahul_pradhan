import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { ExperienceForm } from "@/components/admin/forms/experience-form";
import { emptyExperience } from "@/lib/admin-defaults";

export default function NewExperiencePage() {
  return (
    <>
      <PageHeader title="Add experience" />
      <ExperienceForm defaultValues={emptyExperience} />
      <SaveFirst what="a logo" />
    </>
  );
}
