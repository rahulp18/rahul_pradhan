"use client";

import { FormProvider } from "react-hook-form";
import {
  achievementFormSchema,
  type AchievementFormInput,
} from "@/db/validators";
import {
  createAchievement,
  updateAchievement,
} from "@/server/actions/achievement";
import { useAdminForm } from "../use-admin-form";
import { DateField, MarkdownField, TextField } from "../fields";
import { FormActions } from "../form-actions";

export function AchievementForm({
  id,
  defaultValues,
}: {
  id?: string;
  defaultValues: AchievementFormInput;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: achievementFormSchema,
    defaultValues,
    save: (v) => (id ? updateAchievement(id, v) : createAchievement(v)),
    redirectTo: id ? undefined : "/admin/achievements",
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <TextField name="title" label="Title" />
        <MarkdownField name="description" label="Description" />
        <DateField name="date" label="Date" />
        <TextField name="url" label="Link" type="url" />
        <FormActions pending={pending} cancelHref="/admin/achievements" />
      </form>
    </FormProvider>
  );
}
