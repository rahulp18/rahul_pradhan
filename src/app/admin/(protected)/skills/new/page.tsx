import { SaveFirst } from "@/components/admin/uploads/entity-uploads";
import { PageHeader } from "@/components/admin/page-header";
import { SkillForm } from "@/components/admin/forms/skill-form";
import { emptySkill } from "@/lib/admin-defaults";

export default function NewSkillPage() {
  return (
    <>
      <PageHeader title="Add skill" />
      <SkillForm defaultValues={emptySkill} />
      <SaveFirst what="an icon" />
    </>
  );
}
