import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteButton } from "@/components/admin/delete-button";
import { AchievementForm } from "@/components/admin/forms/achievement-form";
import { achievementDefaults } from "@/lib/admin-defaults";
import { getAchievement } from "@/server/admin/queries";
import { deleteAchievement } from "@/server/actions/achievement";

export default function EditAchievementPage({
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
  const row = await getAchievement(id);
  if (!row) notFound();
  return (
    <>
      <PageHeader
        title="Edit achievement"
        action={
          <DeleteButton
            name={row.title}
            onDelete={deleteAchievement.bind(null, id)}
            redirectTo="/admin/achievements"
          />
        }
      />
      <AchievementForm
        key={row.updatedAt.toISOString()}
        id={id}
        defaultValues={achievementDefaults(row)}
        
      />
    </>
  );
}
