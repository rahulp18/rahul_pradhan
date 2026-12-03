"use client";

import { useId, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileTextIcon, UploadIcon } from "lucide-react";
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
  const [progress, setProgress] = useState<number | null>(null);
  const [removing, startRemove] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { startUpload, isUploading } = useUploadThing(endpoint as "logo", {
    onUploadProgress: (p) => setProgress(p),
    onClientUploadComplete: (res) => {
      setProgress(null);
      if (res.some((r) => !r.serverData?.url)) {
        toast.error("The record changed during upload. The file was discarded.");
      } else {
        toast.success(`${label} uploaded`);
      }
      router.refresh();
    },
    onUploadError: (err) => {
      setProgress(null);
      toast.error(friendlyError(err.message));
    },
  });

  const busy = isUploading || removing;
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
    setProgress(0);
    await startUpload(files, input as { entity: "experience" | "education"; id: string });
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
          <div className="relative h-32 w-full max-w-xs overflow-hidden rounded-md border bg-muted/40">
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
        className={cn(
          "flex flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 p-6 text-center text-sm transition-colors hover:border-primary/50 hover:bg-muted/50",
          dragging && "border-primary bg-primary/5",
        )}
      >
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
          <UploadIcon />
          {currentUrl && showPreview ? "Replace" : multiple ? "Choose files" : "Choose file"}
        </Button>
        <p className="text-xs text-muted-foreground">
          or drag and drop · {limit.hint}
        </p>
        {progress !== null ? (
          <div
            role="progressbar"
            aria-label={`${label} upload progress`}
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full bg-primary transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        ) : null}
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
