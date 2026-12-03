"use client";

import { FormProvider, useController } from "react-hook-form";
import { skillFormSchema, type SkillFormInput } from "@/db/validators";
import { createSkill, updateSkill } from "@/server/actions/skill";
import { cn } from "@/lib/utils";
import { SKILL_CATEGORIES } from "@/lib/admin-options";
import { useAdminForm } from "../use-admin-form";
import { SelectField, TextField } from "../fields";
import { FormActions } from "../form-actions";
import { ImagePlaceholder } from "../image-placeholder";

const LEVELS = [
  { value: 1, label: "Beginner" },
  { value: 2, label: "Basic" },
  { value: 3, label: "Intermediate" },
  { value: 4, label: "Advanced" },
  { value: 5, label: "Expert" },
];

function LevelField() {
  const { field, fieldState } = useController({ name: "level" });
  const err = fieldState.error?.message;
  return (
    <div className="flex flex-col gap-1.5">
      <span id="level-label" className="text-sm font-medium">
        Level
      </span>
      <div role="radiogroup" aria-labelledby="level-label" className="flex flex-wrap gap-1.5">
        {LEVELS.map((l) => {
          const selected = field.value === l.value;
          return (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => field.onChange(l.value)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-muted",
              )}
            >
              {l.value} · {l.label}
            </button>
          );
        })}
      </div>
      {err ? (
        <p role="alert" className="text-xs text-destructive">
          {err}
        </p>
      ) : null}
    </div>
  );
}

export function SkillForm({
  id,
  defaultValues,
  iconUrl,
}: {
  id?: string;
  defaultValues: SkillFormInput;
  iconUrl?: string | null;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: skillFormSchema,
    defaultValues,
    save: (v) => (id ? updateSkill(id, v) : createSkill(v)),
    redirectTo: id ? undefined : "/admin/skills",
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-2xl flex-col gap-5">
        <TextField name="name" label="Name" />
        <SelectField name="category" label="Category" options={SKILL_CATEGORIES} />
        <LevelField />
        <ImagePlaceholder label="Icon" url={iconUrl} />
        <FormActions pending={pending} cancelHref="/admin/skills" />
      </form>
    </FormProvider>
  );
}
