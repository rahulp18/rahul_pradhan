"use client";

import { FormProvider } from "react-hook-form";
import {
  guideScriptFormSchema,
  type GuideScriptFormInput,
} from "@/db/validators";
import { updateGuideScript } from "@/server/actions/guide";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminForm } from "../use-admin-form";
import { LinesField, TextField } from "../fields";
import { FormActions } from "../form-actions";

type Station = Parameters<typeof updateGuideScript>[0];

/** One card per station; each saves independently. */
export function GuideStationForm({
  station,
  defaultValues,
}: {
  station: Station;
  defaultValues: GuideScriptFormInput;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: guideScriptFormSchema,
    defaultValues,
    save: (v) => updateGuideScript(station, v),
    successMessage: `Saved ${station} script`,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="capitalize">{station}</CardTitle>
      </CardHeader>
      <CardContent>
        <FormProvider {...form}>
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            <TextField name="title" label="Title" />
            <LinesField name="lines" label="Lines" addLabel="Add line" />
            <FormActions pending={pending} />
          </form>
        </FormProvider>
      </CardContent>
    </Card>
  );
}
