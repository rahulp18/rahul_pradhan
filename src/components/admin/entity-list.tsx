import Link from "next/link";
import type { ReactNode } from "react";
import { PencilIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteButton } from "./delete-button";
import { SortableList } from "./sortable-list";

type Result = { ok: true } | { ok: false; error: string };

export type EntityRow = {
  id: string;
  /** Used in aria-labels and the delete confirmation. */
  name: string;
  primary: ReactNode;
  secondary?: ReactNode;
};

export function EntityList({
  basePath,
  noun,
  rows,
  reorder,
  remove,
}: {
  basePath: string;
  /** Singular noun for empty state, e.g. "experience". */
  noun: string;
  rows: EntityRow[];
  reorder: (input: { ids: string[] }) => Promise<Result>;
  remove: (id: string) => Promise<Result>;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="mb-4 text-sm text-muted-foreground">
          Nothing here yet.
        </p>
        <Button nativeButton={false} render={<Link href={`${basePath}/new`} />}>
          <PlusIcon />
          Add your first {noun}
        </Button>
      </div>
    );
  }

  return (
    <SortableList
      onReorder={reorder}
      items={rows.map((r) => ({
        id: r.id,
        label: r.name,
        content: (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate font-medium">{r.primary}</div>
              {r.secondary ? (
                <div className="truncate text-sm text-muted-foreground">
                  {r.secondary}
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={`${basePath}/${r.id}`} aria-label={`Edit ${r.name}`} />}
              >
                <PencilIcon />
                Edit
              </Button>
              <DeleteButton name={r.name} onDelete={remove.bind(null, r.id)} />
            </div>
          </div>
        ),
      }))}
    />
  );
}

export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Button nativeButton={false} render={<Link href={href} />}>
      <PlusIcon />
      {label}
    </Button>
  );
}

export function ListSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="flex max-w-2xl flex-col gap-4" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  );
}
