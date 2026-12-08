import { Suspense } from "react";
import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { ExperienceForm } from "@/components/admin/forms/experience-form";
import { emptyExperience } from "@/lib/admin-defaults";
import { listSkillOptions } from "@/server/admin/queries";

export default function NewExperiencePage() {
  return (
    <>
      <PageHeader title="Add experience" />
      {/* The skill picker reads the session, so it renders inside Suspense. */}
      <Suspense fallback={<FormSkeleton />}>
        <Editor />
      </Suspense>
      <SaveFirst what="a logo" />
    </>
  );
}

async function Editor() {
  const skillOptions = await listSkillOptions();
  return <ExperienceForm defaultValues={emptyExperience} skillOptions={skillOptions} />;
}
