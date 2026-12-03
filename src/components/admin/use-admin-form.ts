"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldValues, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";

type SaveResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Shared form plumbing: same zod schema as the server, server field errors
 * mapped onto fields, toast + redirect on success, unsaved-changes warning.
 */
export function useAdminForm<I extends FieldValues, O>({
  schema,
  defaultValues,
  save,
  redirectTo,
  successMessage = "Saved",
}: {
  schema: z.ZodType<O, I>;
  defaultValues: I;
  save: (values: O) => Promise<SaveResult>;
  /** Navigate here after a successful save (create flows). */
  redirectTo?: string;
  successMessage?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useForm<I, unknown, O>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues as never,
  });
  const { isDirty } = form.formState;

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await save(values);
      if (!res.ok) {
        if (res.fieldErrors) {
          for (const [field, messages] of Object.entries(res.fieldErrors)) {
            form.setError(field as Path<I>, { message: messages[0] });
          }
        }
        toast.error(res.error);
        return;
      }
      toast.success(successMessage);
      // Clear the dirty flag so the unload warning doesn't fire after saving.
      form.reset(form.getValues());
      if (redirectTo) router.push(redirectTo);
    });
  });

  return { form, onSubmit, pending };
}
