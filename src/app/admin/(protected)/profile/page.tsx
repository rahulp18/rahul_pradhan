import { ProfileUploads } from "@/components/admin/uploads/entity-uploads";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { ProfileForm } from "@/components/admin/forms/profile-form";
import { profileDefaults } from "@/lib/admin-defaults";
import { getProfileForEdit } from "@/server/admin/queries";

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" description="Your name, headline, bio, and links." />
      <Suspense fallback={<FormSkeleton />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  const row = await getProfileForEdit();
  return (
    <>
      <ProfileForm
        key={row?.updatedAt.toISOString() ?? "new"}
        defaultValues={profileDefaults(row)}
      />
      <ProfileUploads
        exists={Boolean(row)}
        avatarUrl={row?.avatarUrl}
        resumeUrl={row?.resumeUrl}
      />
    </>
  );
}
