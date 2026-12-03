"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteOrphanedFiles } from "@/server/actions/storage";

export function DeleteOrphansButton({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="destructive"
      size="sm"
      disabled={pending || count === 0}
      onClick={() =>
        start(async () => {
          const res = await deleteOrphanedFiles();
          if (!res.ok) {
            toast.error(res.error);
            return;
          }
          toast.success(`Deleted ${res.data.deleted} file(s)`);
          router.refresh();
        })
      }
    >
      {pending ? "Deleting…" : `Delete ${count} orphan${count === 1 ? "" : "s"}`}
    </Button>
  );
}
