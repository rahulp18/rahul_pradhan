"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateProjectGallery } from "@/server/actions/project";
import { GALLERY_MAX } from "@/lib/upload-limits";
import { cn } from "@/lib/utils";
import { FileUpload } from "./file-upload";

export type GalleryItem = { url: string; key: string; alt?: string };

function Thumb({
  item,
  index,
  onAlt,
  onRemove,
}: {
  item: GalleryItem;
  index: number;
  onAlt: (alt: string) => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.key });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-card p-2",
        isDragging && "z-10 opacity-80 shadow-md",
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-md bg-muted/40">
        <Image
          src={item.url}
          alt={item.alt || `Gallery image ${index + 1}`}
          fill
          sizes="(min-width: 640px) 200px, 50vw"
          className="object-contain"
        />
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Reorder image ${index + 1}`}
          className="absolute left-1 top-1 cursor-grab rounded bg-background/80 p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <GripVerticalIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove image ${index + 1}`}
          className="absolute right-1 top-1 rounded bg-background/80 p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <XIcon className="size-4" />
        </button>
      </div>
      <Input
        value={item.alt ?? ""}
        maxLength={150}
        onChange={(e) => onAlt(e.target.value)}
        placeholder="Alt text"
        aria-label={`Alt text for image ${index + 1}`}
      />
    </li>
  );
}

export function GalleryManager({
  projectId,
  initial,
}: {
  projectId: string;
  initial: GalleryItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, startTransition] = useTransition();

  // Re-sync when the server data changes (after an upload or save + refresh).
  const serverSig = initial.map((i) => `${i.key}|${i.alt ?? ""}`).join(",");
  const [lastSig, setLastSig] = useState(serverSig);
  if (serverSig !== lastSig) {
    setLastSig(serverSig);
    setItems(initial);
    setSaved(initial);
  }

  const sig = (list: GalleryItem[]) => list.map((i) => `${i.key}|${i.alt ?? ""}`).join(",");
  const dirty = sig(items) !== sig(saved);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setItems((cur) => {
      const from = cur.findIndex((i) => i.key === active.id);
      const to = cur.findIndex((i) => i.key === over.id);
      return from < 0 || to < 0 ? cur : arrayMove(cur, from, to);
    });
  }

  function save() {
    startTransition(async () => {
      const res = await updateProjectGallery(
        projectId,
        items.map((i) => ({ key: i.key, alt: i.alt?.trim() || undefined })),
      );
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setSaved(items);
      toast.success("Gallery saved");
      router.refresh();
    });
  }

  const remaining = GALLERY_MAX - initial.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          Gallery ({items.length}/{GALLERY_MAX})
        </p>
        <div className="flex items-center gap-2">
          {dirty ? (
            <span role="status" className="text-xs text-muted-foreground">
              Unsaved changes
            </span>
          ) : null}
          <Button type="button" size="sm" onClick={save} disabled={!dirty || pending}>
            {pending ? "Saving…" : "Save gallery"}
          </Button>
        </div>
      </div>

      {items.length > 0 ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((i) => i.key)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item, index) => (
                <Thumb
                  key={item.key}
                  item={item}
                  index={index}
                  onAlt={(alt) =>
                    setItems((cur) => cur.map((c) => (c.key === item.key ? { ...c, alt } : c)))
                  }
                  onRemove={() => setItems((cur) => cur.filter((c) => c.key !== item.key))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="text-sm text-muted-foreground">No gallery images yet.</p>
      )}

      {dirty ? (
        <p className="text-xs text-muted-foreground">
          Save the gallery before adding more images.
        </p>
      ) : remaining > 0 ? (
        <FileUpload
          endpoint="projectGallery"
          input={{ id: projectId }}
          label={`Add images (${remaining} slot${remaining === 1 ? "" : "s"} left)`}
          kind="image"
          showPreview={false}
          maxFiles={remaining}
        />
      ) : null}
    </div>
  );
}
