"use client";

import Link from "next/link";
import { useFormContext } from "react-hook-form";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Sticky save bar: stays visible on long forms and shows unsaved state. */
export function FormActions({
  pending,
  cancelHref,
  saveLabel = "Save changes",
}: {
  pending: boolean;
  cancelHref?: string;
  saveLabel?: string;
}) {
  const { formState } = useFormContext();
  const dirty = formState.isDirty;
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 mt-2 flex items-center gap-2 rounded-b-2xl border-t bg-card/90 px-5 py-3 backdrop-blur sm:-mx-7 sm:-mb-7 sm:px-7">
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" /> : null}
        {pending ? "Saving…" : saveLabel}
      </Button>
      {cancelHref ? (
        <Button
          variant="ghost"
          nativeButton={false}
          render={<Link href={cancelHref} />}
        >
          Cancel
        </Button>
      ) : null}
      {dirty && !pending ? (
        <span role="status" className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
          Unsaved changes
        </span>
      ) : null}
    </div>
  );
}
