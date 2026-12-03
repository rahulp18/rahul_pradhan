/** Upload limits shared by the UploadThing router (enforced) and the UI (UX only). */
export type UploadEndpoint =
  | "avatar"
  | "resume"
  | "logo"
  | "projectCover"
  | "projectGallery"
  | "skillIcon";

export type UploadLimit = {
  mimes: readonly string[];
  /** UploadThing size string, e.g. "2MB". */
  maxFileSize: "512KB" | "1MB" | "2MB" | "4MB";
  maxBytes: number;
  maxFileCount: number;
  hint: string;
};

const KB = 1024;
const MB = 1024 * KB;

const RASTER = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export const GALLERY_MAX = 8;

export const UPLOAD_LIMITS: Record<UploadEndpoint, UploadLimit> = {
  avatar: {
    mimes: RASTER,
    maxFileSize: "2MB",
    maxBytes: 2 * MB,
    maxFileCount: 1,
    hint: "JPG, PNG, WebP, AVIF · max 2 MB",
  },
  resume: {
    mimes: ["application/pdf"],
    maxFileSize: "4MB",
    maxBytes: 4 * MB,
    maxFileCount: 1,
    hint: "PDF · max 4 MB",
  },
  logo: {
    mimes: [...RASTER, "image/svg+xml"],
    maxFileSize: "1MB",
    maxBytes: 1 * MB,
    maxFileCount: 1,
    hint: "JPG, PNG, WebP, AVIF, SVG · max 1 MB",
  },
  projectCover: {
    mimes: RASTER,
    maxFileSize: "4MB",
    maxBytes: 4 * MB,
    maxFileCount: 1,
    hint: "JPG, PNG, WebP, AVIF · max 4 MB",
  },
  projectGallery: {
    mimes: RASTER,
    maxFileSize: "4MB",
    maxBytes: 4 * MB,
    maxFileCount: GALLERY_MAX,
    hint: "JPG, PNG, WebP, AVIF · max 4 MB each",
  },
  skillIcon: {
    mimes: ["image/png", "image/webp", "image/svg+xml"],
    maxFileSize: "512KB",
    maxBytes: 512 * KB,
    maxFileCount: 1,
    hint: "PNG, WebP, SVG · max 512 KB",
  },
};
