import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { GuideStationForm } from "@/components/admin/forms/guide-station-form";
import { guideDefaults } from "@/lib/admin-defaults";
import { listGuideScripts } from "@/server/admin/queries";

export default function GuidePage() {
  return (
    <>
      <PageHeader
        title="Guide script"
        description="What the robot guide says at each station. Each station saves independently."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Stations />
      </Suspense>
    </>
  );
}

async function Stations() {
  const rows = await listGuideScripts();
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No guide stations found. Run <code>pnpm run db:seed</code>.
      </p>
    );
  }
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      {rows.map((r) => (
        <GuideStationForm
          key={`${r.station}-${r.updatedAt.toISOString()}`}
          station={r.station}
          defaultValues={guideDefaults(r)}
        />
      ))}
    </div>
  );
}
