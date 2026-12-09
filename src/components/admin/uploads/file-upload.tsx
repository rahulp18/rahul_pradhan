"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileTextIcon, Loader2Icon, UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useUploadThing } from "@/lib/uploadthing";
import { UPLOAD_LIMITS, type UploadEndpoint } from "@/lib/upload-limits";
import { cn } from "@/lib/utils";

type RemoveResult = { ok: true } | { ok: false; error: string };
type UploadInput = { id: string; entity?: "experience" | "education" };

/**
 * What the visitor sees while a file is in flight.
 *
 * - `uploading`: bytes are leaving the browser; the bar shows real progress.
 * - `saving`: the bytes have arrived and the server is recording the file,
 *   then the page refreshes to show it. Without this stage the indicator
 *   vanished at 100% and the old image sat there for a second or two, which
 *   read as "nothing happened".
 */
type Stage = "idle" | "uploading" | "saving";

/** A picked file, with a local preview URL for images. */
type Pending = { name: string; url: string | null };

function revokeAll(items: Pending[]) {
  for (const item of items) if (item.url) URL.revokeObjectURL(item.url);
}

const USER_FACING = /(too large|size|type|not allowed|unauthorized|at most|save your|not found|file count|no more than)/i;

function friendlyError(message: string): string {
  return USER_FACING.test(message) ? message : "Upload failed. Please try again.";
}

export function FileUpload({
  endpoint,
  input,
  label,
  currentUrl,
  kind,
  onRemove,
  disabledReason,
  showPreview = true,
  maxFiles,
}: {
  endpoint: UploadEndpoint;
  input?: UploadInput;
  label: string;
  currentUrl?: string | null;
  kind: "image" | "pdf";
  onRemove?: () => Promise<RemoveResult>;
  disabledReason?: string;
  showPreview?: boolean;
  /** Caps how many files can be picked at once (e.g. remaining gallery slots). */
  maxFiles?: number;
}) {
  const limit = UPLOAD_LIMITS[endpoint];
  const router = useRouter();
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<Stage>("idle");
  const [pending, setPending] = useState<Pending[]>([]);
  const [removing, startRemove] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Object URLs for the previews; revoked when replaced and on unmount.
  const previewUrls = useRef<Pending[]>([]);
  const errored = useRef(false);
  useEffect(() => () => revokeAll(previewUrls.current), []);

  const { startUpload, isUploading } = useUploadThing(endpoint as "logo", {
    onUploadProgress: (p) => {
      setProgress(p);
      if (p >= 100) setStage("saving");
    },
    onClientUploadComplete: (res) => {
      if (res.some((r) => !r.serverData?.url)) {
        toast.error("The record changed during upload. The file was discarded.");
      } else {
        toast.success(`${label} uploaded`);
      }
      setStage("idle");
      // Held in a transition so "Saving…" stays up until the refreshed page,
      // with the new file in it, has actually rendered.
      startRefresh(() => router.refresh());
    },
    onUploadError: (err) => {
      errored.current = true;
      setStage("idle");
      toast.error(friendlyError(err.message));
    },
  });

  const saving = stage === "saving" || refreshing;
  const uploading = stage !== "idle" || isUploading || refreshing;
  const busy = uploading || removing;
  const percent = saving ? 100 : Math.round(progress);
  const statusText = saving
    ? "Saving…"
    : `Uploading ${pending.length > 1 ? `${pending.length} files` : (pending[0]?.name ?? "file")} · ${percent}%`;
  const allowed = Math.min(limit.maxFileCount, maxFiles ?? limit.maxFileCount);
  const multiple = allowed > 1;

  if (disabledReason) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <p className="mb-1 font-medium text-foreground">{label}</p>
        <p>{disabledReason}</p>
      </div>
    );
  }

  async function handleFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (files.length === 0) return;
    if (files.length > allowed) {
      toast.error(`You can add at most ${allowed} file${allowed === 1 ? "" : "s"} here.`);
      return;
    }
    for (const f of files) {
      if (!limit.mimes.includes(f.type)) {
        toast.error(`${f.name}: file type not allowed. ${limit.hint}`);
        return;
      }
      if (f.size > limit.maxBytes) {
        toast.error(`${f.name}: file too large. ${limit.hint}`);
        return;
      }
    }
    revokeAll(previewUrls.current);
    const next = files.map((f) => ({
      name: f.name,
      url: f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
    }));
    previewUrls.current = next;
    errored.current = false;
    setPending(next);
    setProgress(0);
    setStage("uploading");
    try {
      await startUpload(files, input as { entity: "experience" | "education"; id: string });
    } catch {
      // onUploadError normally reports this; cover a throw that skipped it.
      setStage("idle");
      if (!errored.current) toast.error("Upload failed. Please try again.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function confirmRemove() {
    if (!onRemove) return;
    startRemove(async () => {
      const res = await onRemove();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`${label} removed`);
      setConfirmOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>

      {showPreview && currentUrl ? (
        kind === "pdf" ? (
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm underline underline-offset-4"
          >
            <FileTextIcon className="size-4" />
            View current resume
          </a>
        ) : (
          <div
            className={cn(
              "relative h-32 w-full max-w-xs overflow-hidden rounded-md border bg-muted/40 transition-opacity",
              uploading && "opacity-40",
            )}
          >
            <Image
              src={currentUrl}
              alt={label}
              fill
              sizes="320px"
              unoptimized={limit.mimes.includes("image/svg+xml")}
              className="object-contain"
            />
          </div>
        )
      ) : null}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!busy) void handleFiles(e.dataTransfer.files);
        }}
        aria-busy={uploading || undefined}
        className={cn(
          "flex flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 p-6 text-center text-sm transition-colors",
          uploading
            ? "border-primary/40 bg-primary/5"
            : "hover:border-primary/50 hover:bg-muted/50",
          dragging && "border-primary bg-primary/5",
        )}
      >
        {uploading && pending.length > 0 ? (
          <ul className="flex flex-wrap justify-center gap-2" aria-hidden>
            {pending.map((file, index) => (
              <li
                key={`${index}-${file.name}`}
                className="relative grid size-16 place-items-center overflow-hidden rounded-lg border bg-muted"
              >
                {file.url ? (
                  // A local blob: URL, which next/image cannot load.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.url} alt="" className="size-full object-cover opacity-60" />
                ) : (
                  <FileTextIcon className="size-6 text-muted-foreground" />
                )}
                <span className="absolute inset-0 grid place-items-center bg-background/40">
                  <Loader2Icon className="size-5 animate-spin text-primary" />
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <input
          ref={fileRef}
          id={inputId}
          type="file"
          className="sr-only"
          accept={limit.mimes.join(",")}
          multiple={multiple}
          disabled={busy}
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
          {uploading
            ? saving
              ? "Saving…"
              : "Uploading…"
            : currentUrl && showPreview
              ? "Replace"
              : multiple
                ? "Choose files"
                : "Choose file"}
        </Button>

        {uploading ? (
          <div className="flex w-full max-w-xs flex-col gap-1.5">
            <div
              role="progressbar"
              aria-label={`${label} upload progress`}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full bg-primary transition-[width] duration-300",
                  saving && "animate-pulse",
                )}
                style={{ width: `${Math.max(percent, 4)}%` }}
              />
            </div>
            <p className="truncate text-xs font-medium text-foreground">{statusText}</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">or drag and drop · {limit.hint}</p>
        )}
        <p className="sr-only" aria-live="polite">
          {uploading ? (saving ? `${label}: saving` : `${label}: uploading`) : ""}
        </p>
      </div>

      {onRemove && currentUrl ? (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogTrigger
            render={<Button type="button" variant="outline" size="sm" disabled={busy} />}
          >
            Remove
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {label.toLowerCase()}?</AlertDialogTitle>
              <AlertDialogDescription>
                The file is deleted from storage. This can&rsquo;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
              <Button variant="destructive" onClick={confirmRemove} disabled={removing}>
                {removing ? "Removing…" : "Remove"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
