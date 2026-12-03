import "server-only";
import { UTApi } from "uploadthing/server";

/** Reads UPLOADTHING_TOKEN from the environment. Server-only. */
export const utapi = new UTApi();

/** Best-effort delete: never throws, logs the message only (no secrets). */
export async function deleteUploadedFiles(
  keys: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const unique = [...new Set(keys.filter((k): k is string => Boolean(k)))];
  if (unique.length === 0) return;
  try {
    await utapi.deleteFiles(unique);
  } catch (err) {
    console.error(
      "UploadThing delete failed:",
      err instanceof Error ? err.message : "unknown error",
    );
  }
}
