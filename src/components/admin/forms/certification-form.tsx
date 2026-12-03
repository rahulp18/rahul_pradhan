"use client";

import { FormProvider } from "react-hook-form";
import {
  certificationFormSchema,
  type CertificationFormInput,
} from "@/db/validators";
import {
  createCertification,
  updateCertification,
} from "@/server/actions/certification";
import { useAdminForm } from "../use-admin-form";
import { DateField, TextField } from "../fields";
import { FormActions } from "../form-actions";

export function CertificationForm({
  id,
  defaultValues,
}: {
  id?: string;
  defaultValues: CertificationFormInput;
}) {
  const { form, onSubmit, pending } = useAdminForm({
    schema: certificationFormSchema,
    defaultValues,
    save: (v) => (id ? updateCertification(id, v) : createCertification(v)),
    redirectTo: id ? undefined : "/admin/certifications",
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
        <TextField name="name" label="Name" />
        <TextField name="issuer" label="Issuer" />
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField name="issueDate" label="Issue date" />
          <DateField name="expiryDate" label="Expiry date" />
        </div>
        <TextField name="credentialId" label="Credential ID" />
        <TextField name="credentialUrl" label="Credential URL" type="url" />
        <FormActions pending={pending} cancelHref="/admin/certifications" />
      </form>
    </FormProvider>
  );
}
