"use client";

// Small wrappers around dnd-kit so every list drags the same way:
// mouse needs a 5px move (so clicks still click), touch needs a short
// press (so the page still scrolls), and the keyboard works too:
// focus a handle, Space to pick up, arrows to move, Space to drop.
import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

export function useDragSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

type HandleProps = React.HTMLAttributes<HTMLElement>;

/** Renders children with a drag handle; the item fades while it is dragged. */
export function Sortable({
  id,
  className = "",
  children,
}: {
  id: string;
  className?: string;
  children: (handle: HandleProps, dragging: boolean) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${className} ${isDragging ? "relative z-10 opacity-40" : ""}`}
    >
      {children({ ...attributes, ...listeners }, isDragging)}
    </div>
  );
}

export function DragHandle({ label, ...props }: HandleProps & { label: string }) {
  return (
    <button
      type="button"
      aria-label={`Drag to reorder: ${label}`}
      className="grid h-10 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted/60 hover:bg-surface-2 hover:text-ink active:cursor-grabbing"
      {...props}
    >
      <GripVertical size={16} />
    </button>
  );
}
