"use client";

import { removeProfileFile } from "@/server/actions/profile";
import { removeExperienceLogo } from "@/server/actions/experience";
import { removeEducationLogo } from "@/server/actions/education";
import { removeProjectCover } from "@/server/actions/project";
import { removeSkillIcon } from "@/server/actions/skill";
import { FileUpload } from "./file-upload";
import { GalleryManager, type GalleryItem } from "./gallery-manager";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="mt-6 flex max-w-3xl flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Shown on create pages: files attach to existing records only. */
export function SaveFirst({ what }: { what: string }) {
  return (
    <Section title="Images">
      <p className="text-sm text-muted-foreground">Save first, then add {what}.</p>
    </Section>
  );
}

export function ProfileUploads({
  exists,
  avatarUrl,
  resumeUrl,
}: {
  exists: boolean;
  avatarUrl?: string | null;
  resumeUrl?: string | null;
}) {
  const reason = exists ? undefined : "Save your profile first";
  return (
    <Section title="Avatar and resume">
      <div className="grid gap-6 sm:grid-cols-2">
        <FileUpload
          endpoint="avatar"
          label="Avatar"
          kind="image"
          currentUrl={avatarUrl}
          disabledReason={reason}
          onRemove={() => removeProfileFile({ field: "avatar" })}
        />
        <FileUpload
          endpoint="resume"
          label="Resume"
          kind="pdf"
          currentUrl={resumeUrl}
          disabledReason={reason}
          onRemove={() => removeProfileFile({ field: "resume" })}
        />
      </div>
    </Section>
  );
}

export function LogoUpload({
  entity,
  id,
  url,
}: {
  entity: "experience" | "education";
  id: string;
  url?: string | null;
}) {
  const remove = entity === "experience" ? removeExperienceLogo : removeEducationLogo;
  return (
    <Section title="Logo">
      <FileUpload
        endpoint="logo"
        input={{ entity, id }}
        label={entity === "experience" ? "Company logo" : "Institution logo"}
        kind="image"
        currentUrl={url}
        onRemove={() => remove(id)}
      />
    </Section>
  );
}

export function ProjectUploads({
  id,
  coverUrl,
  gallery,
}: {
  id: string;
  coverUrl?: string | null;
  gallery: GalleryItem[];
}) {
  return (
    <Section title="Images">
      <FileUpload
        endpoint="projectCover"
        input={{ id }}
        label="Cover image"
        kind="image"
        currentUrl={coverUrl}
        onRemove={() => removeProjectCover(id)}
      />
      <GalleryManager projectId={id} initial={gallery} />
    </Section>
  );
}

export function SkillIconUpload({ id, url }: { id: string; url?: string | null }) {
  return (
    <Section title="Icon">
      <FileUpload
        endpoint="skillIcon"
        input={{ id }}
        label="Icon"
        kind="image"
        currentUrl={url}
        onRemove={() => removeSkillIcon(id)}
      />
    </Section>
  );
}
