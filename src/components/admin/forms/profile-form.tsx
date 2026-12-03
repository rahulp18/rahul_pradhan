"use client";

import { FormProvider } from "react-hook-form";
import { profileFormSchema, type ProfileFormInput } from "@/db/validators";
import { saveProfile } from "@/server/actions/profile";
import { useAdminForm } from "../use-admin-form";
import { MarkdownField, SwitchField, TextField } from "../fields";
import { FormActions } from "../form-actions";

export function ProfileForm({
  defaultValues,
}: {
  defaultValues: ProfileFormInput;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: profileFormSchema,
    defaultValues,
    save: (v) => saveProfile(v),
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <TextField name="fullName" label="Full name" />
        <TextField name="headline" label="Headline" />
        <MarkdownField name="bio" label="Bio" />
        <TextField name="location" label="Location" />
        <TextField name="email" label="Email" type="email" />
        <TextField name="phone" label="Phone" type="tel" />
        <fieldset className="flex flex-col gap-4 rounded-lg border p-4">
          <legend className="px-1 text-sm font-medium">Social links</legend>
          <TextField name="socials.github" label="GitHub" type="url" />
          <TextField name="socials.linkedin" label="LinkedIn" type="url" />
          <TextField name="socials.twitter" label="Twitter / X" type="url" />
          <TextField name="socials.website" label="Website" type="url" />
        </fieldset>
        <SwitchField name="availableForWork" label="Available for work" />
        <FormActions pending={pending} />
      </form>
    </FormProvider>
  );
}
