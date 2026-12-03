import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { EducationForm } from "@/components/admin/forms/education-form";
import { emptyEducation } from "@/lib/admin-defaults";

export default function NewEducationPage() {
  return (
    <>
      <PageHeader title="Add education" />
      <EducationForm defaultValues={emptyEducation} />
      <SaveFirst what="a logo" />
    </>
  );
}
