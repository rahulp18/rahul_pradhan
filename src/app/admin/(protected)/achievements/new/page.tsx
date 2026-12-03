import { PageHeader } from "@/components/admin/page-header";
import { AchievementForm } from "@/components/admin/forms/achievement-form";
import { emptyAchievement } from "@/lib/admin-defaults";

export default function NewAchievementPage() {
  return (
    <>
      <PageHeader title="Add achievement" />
      <AchievementForm defaultValues={emptyAchievement} />
    </>
  );
}
