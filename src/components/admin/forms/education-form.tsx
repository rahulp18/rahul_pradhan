"use client";

import { FormProvider } from "react-hook-form";
import { educationFormSchema, type EducationFormInput } from "@/db/validators";
import { createEducation, updateEducation } from "@/server/actions/education";
import { useAdminForm } from "../use-admin-form";
import { DateField, MarkdownField, TextField } from "../fields";
import { FormActions } from "../form-actions";

export function EducationForm({
  id,
  defaultValues,
}: {
  id?: string;
  defaultValues: EducationFormInput;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: educationFormSchema,
    defaultValues,
    save: (v) => (id ? updateEducation(id, v) : createEducation(v)),
    redirectTo: id ? undefined : "/admin/education",
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <TextField name="institution" label="Institution" />
        <TextField name="degree" label="Degree" />
        <TextField name="fieldOfStudy" label="Field of study" />
        <TextField name="location" label="Location" />
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField name="startDate" label="Start date" />
          <DateField name="endDate" label="End date" />
        </div>
        <TextField name="grade" label="Grade" />
        <MarkdownField name="description" label="Description" />
        <FormActions pending={pending} cancelHref="/admin/education" />
      </form>
    </FormProvider>
  );
}
