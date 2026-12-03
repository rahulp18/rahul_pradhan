"use client";

import { FormProvider } from "react-hook-form";
import { profileFormSchema, type ProfileFormInput } from "@/db/validators";
import { saveProfile } from "@/server/actions/profile";
import { useAdminForm } from "../use-admin-form";
import { MarkdownField, SwitchField, TextField } from "../fields";
import { FormActions } from "../form-actions";
import { ImagePlaceholder } from "../image-placeholder";

export function ProfileForm({
  defaultValues,
  avatarUrl,
  resumeUrl,
}: {
  defaultValues: ProfileFormInput;
  avatarUrl?: string | null;
  resumeUrl?: string | null;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: profileFormSchema,
    defaultValues,
    save: (v) => saveProfile(v),
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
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
        <div className="grid gap-4 sm:grid-cols-2">
          <ImagePlaceholder label="Avatar" url={avatarUrl} />
          <ImagePlaceholder label="Resume" url={resumeUrl} />
        </div>
        <FormActions pending={pending} />
      </form>
    </FormProvider>
  );
}
