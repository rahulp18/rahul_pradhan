"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import {
  experienceFormSchema,
  type ExperienceFormInput,
} from "@/db/validators";
import { createExperience, updateExperience } from "@/server/actions/experience";
import { useAdminForm } from "../use-admin-form";
import {
  DateField,
  LinesField,
  MarkdownField,
  SelectField,
  SwitchField,
  TagListField,
  TextField,
} from "../fields";
import { FormActions } from "../form-actions";
import { ImagePlaceholder } from "../image-placeholder";

const TYPES = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "freelance", label: "Freelance" },
];

export function ExperienceForm({
  id,
  defaultValues,
  logoUrl,
}: {
  id?: string;
  defaultValues: ExperienceFormInput;
  logoUrl?: string | null;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: experienceFormSchema,
    defaultValues,
    save: (v) => (id ? updateExperience(id, v) : createExperience(v)),
    redirectTo: id ? undefined : "/admin/experience",
  });
  const [current, setCurrent] = useState(Boolean(id) && !defaultValues.endDate);

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
        <TextField name="role" label="Role" />
        <TextField name="company" label="Company" />
        <SelectField name="employmentType" label="Employment type" options={TYPES} />
        <TextField name="location" label="Location" />
        <SwitchField name="isRemote" label="Remote" />
        <TextField name="companyUrl" label="Company website" type="url" />
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField name="startDate" label="Start date" />
          <DateField name="endDate" label="End date" disabled={current} />
        </div>
        <div className="flex items-center gap-3">
          <input
            id="currently-working"
            type="checkbox"
            checked={current}
            onChange={(e) => {
              setCurrent(e.target.checked);
              if (e.target.checked) {
                form.setValue("endDate", "", { shouldDirty: true, shouldValidate: true });
              }
            }}
            className="size-4"
          />
          <label htmlFor="currently-working" className="text-sm">
            I currently work here
          </label>
        </div>
        <MarkdownField name="description" label="Description" />
        <LinesField name="highlights" label="Highlights" addLabel="Add highlight" />
        <TagListField name="techStack" label="Tech stack" />
        <ImagePlaceholder label="Company logo" url={logoUrl} />
        <FormActions pending={pending} cancelHref="/admin/experience" />
      </form>
    </FormProvider>
  );
}
