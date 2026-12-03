import { PageHeader } from "@/components/admin/page-header";
import { ExperienceForm } from "@/components/admin/forms/experience-form";
import { emptyExperience } from "@/lib/admin-defaults";

export default function NewExperiencePage() {
  return (
    <>
      <PageHeader title="Add experience" />
      <ExperienceForm defaultValues={emptyExperience} />
    </>
  );
}
