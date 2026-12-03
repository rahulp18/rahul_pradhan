import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/entity-list";
import { DeleteOrphansButton } from "@/components/admin/delete-orphans-button";
import { getStorageOverview } from "@/server/admin/queries";

export default function StoragePage() {
  return (
    <>
      <PageHeader
        title="Storage"
        description="Uploaded files that nothing references (older than 1 hour) can be cleaned up."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Overview />
      </Suspense>
    </>
  );
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

async function Overview() {
  const { usage, total, referenced, orphans } = await getStorageOverview();
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          ["Used", `${fmtBytes(usage.appTotalBytes)} of ${fmtBytes(usage.limitBytes)}`],
          ["Files", String(total)],
          ["In use", String(referenced)],
          ["Orphans", String(orphans.length)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border p-3">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="text-sm font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Orphaned files</h2>
        <DeleteOrphansButton count={orphans.length} />
      </div>
      {orphans.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orphaned files.</p>
      ) : (
        <ul className="divide-y rounded-lg border text-sm">
          {orphans.map((o) => (
            <li key={o.key} className="flex flex-wrap justify-between gap-2 p-3">
              <span className="break-all">{o.name}</span>
              <span className="text-muted-foreground">
                {fmtBytes(o.size)} · {new Date(o.uploadedAt).toISOString().slice(0, 16).replace("T", " ")} UTC
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
