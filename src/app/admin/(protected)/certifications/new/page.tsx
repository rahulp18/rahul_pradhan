import { PageHeader } from "@/components/admin/page-header";
import { CertificationForm } from "@/components/admin/forms/certification-form";
import { emptyCertification } from "@/lib/admin-defaults";

export default function NewCertificationPage() {
  return (
    <>
      <PageHeader title="Add certification" />
      <CertificationForm defaultValues={emptyCertification} />
    </>
  );
}
