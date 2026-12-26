"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  pointerWithin,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowLeft, Check, Dices, Flag, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  arrayMove,
  currentMilestone,
  formatDate,
  goalProgress,
  isOverdue,
  moveTask,
  newId,
  rollPool,
} from "@/lib/logic";
import { useSnowball } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useDragSensors } from "./dnd";
import { ConfirmDialog, EditDialog } from "./EditDialog";
import { InlineText } from "./InlineText";
import { MilestoneCard, TaskRow } from "./MilestoneCard";
import { ProgressBar } from "./ProgressBar";
import { Button } from "./ui/Button";
import { inputClass } from "./ui/Dialog";

// Drag ids carry a prefix so one DndContext can sort milestones and tasks.
const M = "m:", T = "t:";
const rawId = (id: string | number) => String(id).slice(2);

/**
 * Milestones only collide with milestones. Tasks prefer the task under the
 * pointer, then the milestone under it (drop on a card = add to its end).
 */
const collision: CollisionDetection = (args) => {
  const isTask = String(args.active.id).startsWith(T);
  const pick = (prefix: string) =>
    args.droppableContainers.filter((c) => String(c.id).startsWith(prefix));
  if (!isTask) return closestCenter({ ...args, droppableContainers: pick(M) });
  const overTask = pointerWithin({ ...args, droppableContainers: pick(T) });
  if (overTask.length) return overTask;
  const overMilestone = pointerWithin({ ...args, droppableContainers: pick(M) });
  if (overMilestone.length) return overMilestone;
  return closestCenter({ ...args, droppableContainers: pick(T) });
};

export function GoalView() {
  const id = useSearchParams().get("id") ?? "";
  const { goals, ready, update, removeGoal, openRoll } = useSnowball();
  const router = useRouter();
  const sensors = useDragSensors();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);

  if (!ready) return null;
  const goal = goals.find((g) => g.id === id);

  if (!goal) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Goal not found</h1>
        <p className="mt-2 text-muted">It may have been deleted.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-brand">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const p = goalProgress(goal);
  const doable = rollPool(goals, goal.id).length;
  const current = currentMilestone(goal);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragId(null);
    if (!over || active.id === over.id) return;
    const a = String(active.id), o = String(over.id);
    if (a.startsWith(M) && o.startsWith(M)) {
      update(goal.id, (g) => {
        const from = g.segments.findIndex((s) => s.id === rawId(a));
        const to = g.segments.findIndex((s) => s.id === rawId(o));
        g.segments = arrayMove(g.segments, from, to);
      });
    } else if (a.startsWith(T)) {
      update(goal.id, (g) => {
        if (o.startsWith(M)) {
          const seg = g.segments.find((s) => s.id === rawId(o));
          if (!seg || seg.tasks.some((t) => t.id === rawId(a))) return; // already there
          moveTask(g, rawId(a), seg.id, seg.tasks.length);
        } else {
          const seg = g.segments.find((s) => s.tasks.some((t) => t.id === rawId(o)));
          if (seg) moveTask(g, rawId(a), seg.id, seg.tasks.findIndex((t) => t.id === rawId(o)));
        }
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> Dashboard
      </Link>

      <header className="mt-4 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <InlineText
            value={goal.title}
            label="Goal name"
            className="text-3xl font-bold tracking-tight sm:text-4xl"
            onSave={(title) => update(goal.id, (g) => void (g.title = title))}
          />
          {goal.description && <p className="mt-2 max-w-[60ch] text-muted">{goal.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="accent" onClick={() => openRoll(goal.id)} disabled={!doable}>
            <Dices size={18} /> Roll here
          </Button>
          <Button size="icon" aria-label="Edit goal details" onClick={() => setEditing(true)}>
            <Pencil size={18} />
          </Button>
          <Button size="icon" aria-label="Delete goal" onClick={() => setDeleting(true)}>
            <Trash2 size={18} />
          </Button>
        </div>
      </header>

      <Roadmap goal={goal} currentId={current?.id} />

      <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
          <span className="font-semibold">
            {p.done} of {p.total} tasks done
          </span>
          <span className="text-muted">
            {goal.segments.filter((s) => s.status === 2).length} of {goal.segments.length} milestones reached
          </span>
        </div>
        <ProgressBar p={p} className="h-3" />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Milestones</h2>
          {goal.segments.length > 1 && <p className="text-sm text-muted">Drag the handles to reorder</p>}
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={collision}
          onDragStart={(e) => setDragId(String(e.active.id))}
          onDragCancel={() => setDragId(null)}
          onDragEnd={onDragEnd}
          accessibility={{ announcements: announcements(goal) }}
        >
          <SortableContext items={goal.segments.map((s) => M + s.id)} strategy={verticalListSortingStrategy}>
            <div className="grid gap-4">
              {goal.segments.map((s, i) => (
                <MilestoneCard key={s.id} goal={goal} segment={s} number={i + 1} current={s.id === current?.id} />
              ))}
            </div>
          </SortableContext>
          <DragOverlay>{dragId ? <Overlay goal={goal} dragId={dragId} /> : null}</DragOverlay>
        </DndContext>

        {!goal.segments.length && (
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-muted">
            Split this goal into 3 to 5 milestones, like checkpoints on a trail. Then add small tasks to each.
          </p>
        )}

        <form
          className="mt-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const title = msTitle.trim();
            if (!title) return;
            update(goal.id, (g) =>
              g.segments.push({ id: newId(), title, description: "", status: 0, dueDate: msDate, tasks: [] }),
            );
            setMsTitle("");
            setMsDate("");
          }}
        >
          <input
            className={`${inputClass} min-w-0 flex-[1_1_16rem]`}
            value={msTitle}
            onChange={(e) => setMsTitle(e.target.value)}
            placeholder="New milestone, e.g. Read all hiragana"
            aria-label="New milestone name"
          />
          <input
            type="date"
            className={`${inputClass.replace("w-full ", "")} w-full sm:w-44`}
            value={msDate}
            onChange={(e) => setMsDate(e.target.value)}
            aria-label="Target date (optional)"
            title="Target date (optional)"
          />
          <Button type="submit" variant="primary" disabled={!msTitle.trim()}>
            <Plus size={18} /> Add milestone
          </Button>
        </form>
      </section>

      <EditDialog
        open={editing}
        onClose={() => setEditing(false)}
        heading="Edit goal"
        initial={goal}
        onSave={(title, description) =>
          update(goal.id, (g) => {
            g.title = title;
            g.description = description;
          })
        }
      />
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        heading="Delete goal?"
        message={`“${goal.title}” and its ${p.total} task${p.total === 1 ? "" : "s"} will be deleted. You can undo right after.`}
        onConfirm={() => {
          router.push("/");
          removeGoal(goal.id);
        }}
      />
    </div>
  );
}

/** Screen reader messages that name items instead of reading their ids. */
function announcements(goal: Goal) {
  const name = (id: string | number | undefined) => {
    const raw = rawId(id ?? "");
    const s = goal.segments.find((x) => x.id === raw);
    if (s) return `milestone ${s.title}`;
    const t = goal.segments.flatMap((x) => x.tasks).find((x) => x.id === raw);
    return t ? `task ${t.title}` : "item";
  };
  return {
    onDragStart: ({ active }: { active: { id: string | number } }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `${name(active.id)} is over ${name(over.id)}.` : `${name(active.id)} is not over a drop area.`,
    onDragEnd: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `Dropped ${name(active.id)} at ${name(over.id)}.` : `Dropped ${name(active.id)}.`,
    onDragCancel: ({ active }: { active: { id: string | number } }) => `Cancelled moving ${name(active.id)}.`,
  };
}

/** What follows the pointer while dragging. */
function Overlay({ goal, dragId }: { goal: Goal; dragId: string }) {
  if (dragId.startsWith(M)) {
    const s = goal.segments.find((x) => x.id === rawId(dragId));
    return s ? (
      <div className="rounded-2xl border border-brand bg-surface p-4 text-lg font-bold shadow-2xl">{s.title}</div>
    ) : null;
  }
  const seg = goal.segments.find((s) => s.tasks.some((t) => t.id === rawId(dragId)));
  const task = seg?.tasks.find((t) => t.id === rawId(dragId));
  return seg && task ? <TaskRow task={task} segment={seg} overlay /> : null;
}

/** The milestones as steps on a line: done, current, then upcoming. */
function Roadmap({ goal, currentId }: { goal: Goal; currentId?: string }) {
  if (!goal.segments.length) return null;
  const allDone = goal.segments.every((s) => s.status === 2) && goalProgress(goal).total > 0;
  return (
    <nav aria-label="Milestone roadmap" className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface px-4 py-5">
      <ol className="flex min-w-max items-start">
        {goal.segments.map((s, i) => {
          const done = s.status === 2, isCurrent = s.id === currentId, overdue = isOverdue(s);
          return (
            <li key={s.id} className="flex items-start">
              <a href={`#milestone-${s.id}`} className="group flex w-28 flex-col items-center text-center sm:w-32">
                <span
                  className={`grid h-9 w-9 place-items-center rounded-full border-2 text-sm font-bold transition group-hover:scale-110 ${done ? "border-done bg-done text-white" : isCurrent ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-muted"}`}
                >
                  {done ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                <span className={`mt-2 line-clamp-2 text-xs font-semibold ${isCurrent ? "text-brand" : done ? "text-ink" : "text-muted"}`}>
                  {s.title || "(untitled)"}
                </span>
                {s.dueDate && (
                  <span className={`text-[11px] ${overdue ? "font-semibold text-accent" : "text-muted"}`}>
                    {formatDate(s.dueDate)}
                  </span>
                )}
              </a>
              <span className={`mt-[18px] h-0.5 w-6 shrink-0 sm:w-10 ${done ? "bg-done" : "bg-line"}`} />
            </li>
          );
        })}
        <li className="flex w-20 flex-col items-center text-center">
          <span className={`grid h-9 w-9 place-items-center rounded-full ${allDone ? "bg-accent text-white" : "bg-surface-2 text-muted"}`}>
            <Flag size={16} />
          </span>
          <span className="mt-2 text-xs font-semibold text-muted">Goal</span>
        </li>
      </ol>
    </nav>
  );
}
