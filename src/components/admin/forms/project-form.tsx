"use client";

import { FormProvider } from "react-hook-form";
import { projectFormSchema, type ProjectFormInput } from "@/db/validators";
import { createProject, updateProject } from "@/server/actions/project";
import { useAdminForm } from "../use-admin-form";
import {
  DateField,
  MarkdownField,
  SwitchField,
  TagListField,
  TextField,
  TextareaField,
} from "../fields";
import { Button } from "@/components/ui/button";
import { FormActions } from "../form-actions";
import { ImagePlaceholder } from "../image-placeholder";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160)
    .replace(/-+$/g, "");
}

export function ProjectForm({
  id,
  defaultValues,
  coverUrl,
}: {
  id?: string;
  defaultValues: ProjectFormInput;
  coverUrl?: string | null;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: projectFormSchema,
    defaultValues,
    save: (v) => (id ? updateProject(id, v) : createProject(v)),
    redirectTo: id ? undefined : "/admin/projects",
  });
  const slug = form.watch("slug");
  const slugChanged = Boolean(id) && slug !== defaultValues.slug;

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
        <TextField name="title" label="Title" />
        <div className="flex flex-col gap-2">
          <TextField
            name="slug"
            label="Slug"
            description="Lowercase letters, numbers and hyphens. Becomes part of the project's public URL."
          />
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                form.setValue("slug", slugify(form.getValues("title") ?? ""), {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              Generate from title
            </Button>
          </div>
          {slugChanged ? (
            <p role="status" className="text-xs text-amber-600 dark:text-amber-400">
              Changing the slug changes this project&rsquo;s public URL. Existing
              links to the old URL will break.
            </p>
          ) : null}
        </div>
        <TextareaField name="summary" label="Summary" rows={2} />
        <MarkdownField name="description" label="Description" />
        <TagListField name="techStack" label="Tech stack" />
        <TextField name="repoUrl" label="Repository URL" type="url" />
        <TextField name="liveUrl" label="Live URL" type="url" />
        <SwitchField name="featured" label="Featured" />
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField name="startDate" label="Start date" />
          <DateField name="endDate" label="End date" />
        </div>
        <ImagePlaceholder label="Cover image" url={coverUrl} />
        <FormActions pending={pending} cancelHref="/admin/projects" />
      </form>
    </FormProvider>
  );
}
