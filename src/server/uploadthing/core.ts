import "server-only";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { education, experience, profile, project, skill } from "@/db/schema";
import { requireAdmin, UnauthorizedError } from "@/server/auth/guards";
import { invalidatePortfolioFromRoute } from "@/server/cache";
import {
  GALLERY_MAX,
  UPLOAD_LIMITS,
  type UploadEndpoint,
} from "@/lib/upload-limits";
import { deleteUploadedFiles } from "./utapi";

const f = createUploadthing();

function config(endpoint: UploadEndpoint) {
  const l = UPLOAD_LIMITS[endpoint];
  return Object.fromEntries(
    l.mimes.map((m) => [m, { maxFileSize: l.maxFileSize, maxFileCount: l.maxFileCount }]),
  );
}

async function guard(): Promise<void> {
  try {
    await requireAdmin();
  } catch (err) {
    if (err instanceof UnauthorizedError) throw new UploadThingError("Unauthorized");
    throw err;
  }
}

type Target = {
  table: PgTable;
  idCol: PgColumn;
  keyCol: PgColumn;
  updatedAt: PgColumn;
  values: (url: string, key: string) => Record<string, unknown>;
};

const targets = {
  profileAvatar: {
    table: profile,
    idCol: profile.id,
    keyCol: profile.avatarKey,
    updatedAt: profile.updatedAt,
    values: (avatarUrl, avatarKey) => ({ avatarUrl, avatarKey }),
  },
  profileResume: {
    table: profile,
    idCol: profile.id,
    keyCol: profile.resumeKey,
    updatedAt: profile.updatedAt,
    values: (resumeUrl, resumeKey) => ({ resumeUrl, resumeKey }),
  },
  experienceLogo: {
    table: experience,
    idCol: experience.id,
    keyCol: experience.logoKey,
    updatedAt: experience.updatedAt,
    values: (logoUrl, logoKey) => ({ logoUrl, logoKey }),
  },
  educationLogo: {
    table: education,
    idCol: education.id,
    keyCol: education.logoKey,
    updatedAt: education.updatedAt,
    values: (logoUrl, logoKey) => ({ logoUrl, logoKey }),
  },
  projectCover: {
    table: project,
    idCol: project.id,
    keyCol: project.coverKey,
    updatedAt: project.updatedAt,
    values: (coverUrl, coverKey) => ({ coverUrl, coverKey }),
  },
  skillIcon: {
    table: skill,
    idCol: skill.id,
    keyCol: skill.iconKey,
    updatedAt: skill.updatedAt,
    values: (iconUrl, iconKey) => ({ iconUrl, iconKey }),
  },
} satisfies Record<string, Target>;

type TargetName = keyof typeof targets;

async function rowExists(t: Target, id: string | number): Promise<boolean> {
  const rows = await db.select({ id: t.idCol }).from(t.table).where(eq(t.idCol, id)).limit(1);
  return rows.length > 0;
}

/** Writes url+key in one transaction, then deletes the previous file (after commit). */
async function replaceFile(
  name: TargetName,
  id: string | number,
  file: { ufsUrl: string; key: string },
): Promise<{ url: string }> {
  const t: Target = targets[name];
  const oldKey = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ key: t.keyCol })
      .from(t.table)
      .where(eq(t.idCol, id))
      .for("update");
    if (!row) return undefined;
    await tx
      .update(t.table)
      // Keep updatedAt: admin forms are keyed on it and must not remount on upload.
      .set({ ...t.values(file.ufsUrl, file.key), updatedAt: sql`${t.updatedAt}` } as PgUpdateSetSource<PgTable>)
      .where(eq(t.idCol, id));
    return (row.key as string | null) ?? null;
  });
  if (oldKey === undefined) {
    // The record vanished mid-upload: don't leave the new file orphaned.
    await deleteUploadedFiles([file.key]);
    return { url: "" };
  }
  if (oldKey !== file.key) await deleteUploadedFiles([oldKey]);
  invalidatePortfolioFromRoute();
  return { url: file.ufsUrl };
}

function need(ok: boolean, message = "Record not found"): void {
  if (!ok) throw new UploadThingError(message);
}

const idInput = z.object({ id: z.uuid() });
const logoInput = z.object({
  entity: z.enum(["experience", "education"]),
  id: z.uuid(),
});

export const ourFileRouter = {
  avatar: f(config("avatar"))
    .middleware(async () => {
      await guard();
      need(await rowExists(targets.profileAvatar, 1), "Save your profile first");
      return {};
    })
    .onUploadComplete(({ file }) => replaceFile("profileAvatar", 1, file)),

  resume: f(config("resume"))
    .middleware(async () => {
      await guard();
      need(await rowExists(targets.profileResume, 1), "Save your profile first");
      return {};
    })
    .onUploadComplete(({ file }) => replaceFile("profileResume", 1, file)),

  logo: f(config("logo"))
    .input(logoInput)
    .middleware(async ({ input }) => {
      await guard();
      const name: TargetName =
        input.entity === "experience" ? "experienceLogo" : "educationLogo";
      need(await rowExists(targets[name], input.id));
      return { name, id: input.id };
    })
    .onUploadComplete(({ metadata, file }) =>
      replaceFile(metadata.name, metadata.id, file),
    ),

  projectCover: f(config("projectCover"))
    .input(idInput)
    .middleware(async ({ input }) => {
      await guard();
      need(await rowExists(targets.projectCover, input.id));
      return { id: input.id };
    })
    .onUploadComplete(({ metadata, file }) =>
      replaceFile("projectCover", metadata.id, file),
    ),

  projectGallery: f(config("projectGallery"))
    .input(idInput)
    .middleware(async ({ input, files }) => {
      await guard();
      const [row] = await db
        .select({ n: sql<number>`jsonb_array_length(${project.gallery})` })
        .from(project)
        .where(eq(project.id, input.id))
        .limit(1);
      need(Boolean(row));
      if (Number(row?.n ?? 0) + files.length > GALLERY_MAX) {
        throw new UploadThingError(`A project can have at most ${GALLERY_MAX} gallery images`);
      }
      return { id: input.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Atomic append: parallel callbacks for a multi-file upload can't lose images.
      const rows = await db
        .update(project)
        .set({
          updatedAt: sql`${project.updatedAt}`,
          gallery: sql`${project.gallery} || jsonb_build_array(jsonb_build_object('url', ${file.ufsUrl}::text, 'key', ${file.key}::text))`,
        })
        .where(
          sql`${project.id} = ${metadata.id} and jsonb_array_length(${project.gallery}) < ${GALLERY_MAX}`,
        )
        .returning({ id: project.id });
      if (rows.length === 0) {
        await deleteUploadedFiles([file.key]);
        return { url: "" };
      }
      invalidatePortfolioFromRoute();
      return { url: file.ufsUrl };
    }),

  skillIcon: f(config("skillIcon"))
    .input(idInput)
    .middleware(async ({ input }) => {
      await guard();
      need(await rowExists(targets.skillIcon, input.id));
      return { id: input.id };
    })
    .onUploadComplete(({ metadata, file }) =>
      replaceFile("skillIcon", metadata.id, file),
    ),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
