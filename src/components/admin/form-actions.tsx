"use client";

import Link from "next/link";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FormActions({
  pending,
  cancelHref,
  saveLabel = "Save",
}: {
  pending: boolean;
  cancelHref?: string;
  saveLabel?: string;
}) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" /> : null}
        {pending ? "Saving…" : saveLabel}
      </Button>
      {cancelHref ? (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={cancelHref} />}
        >
          Cancel
        </Button>
      ) : null}
    </div>
  );
}
