"use client";

import { useState, type ReactNode } from "react";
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
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type SortableItem = { id: string; label: string; content: ReactNode };
type Result = { ok: true } | { ok: false; error: string };

function Row({ item }: { item: SortableItem }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-card p-3",
        isDragging && "relative z-10 shadow-md",
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${item.label}. Press space to pick up, arrow keys to move.`}
        className="cursor-grab touch-none rounded p-1 text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <div className="min-w-0 flex-1">{item.content}</div>
    </li>
  );
}

function SortableListInner({
  items,
  onReorder,
}: {
  items: SortableItem[];
  onReorder: (input: { ids: string[] }) => Promise<Result>;
}) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const byId = new Map(items.map((i) => [i.id, i]));

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const prev = order;
    const next = arrayMove(
      prev,
      prev.indexOf(String(active.id)),
      prev.indexOf(String(over.id)),
    );
    setOrder(next);
    const res = await onReorder({ ids: next });
    if (!res.ok) {
      setOrder(prev);
      toast.error(res.error);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {order.map((id) => {
            const item = byId.get(id);
            return item ? <Row key={id} item={item} /> : null;
          })}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

/** Remounts only when items are added or removed, so keyboard focus survives a reorder. */
export function SortableList(props: {
  items: SortableItem[];
  onReorder: (input: { ids: string[] }) => Promise<Result>;
}) {
  return (
    <SortableListInner
      key={props.items.map((i) => i.id).sort().join(",")}
      {...props}
    />
  );
}
