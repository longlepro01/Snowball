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
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  arrayMove,
  currentMilestone,
  goalProgress,
  moveTask,
  newId,
  rollPool,
} from "@/lib/logic";
import { goalColor } from "@/lib/game";
import { useSnowball } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useDragSensors } from "./dnd";
import { ConfirmDialog, EditDialog } from "./EditDialog";
import { InlineText } from "./InlineText";
import { Mascot } from "./Mascot";
import { MilestoneCard, TaskRow } from "./MilestoneCard";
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
  const color = goalColor(goals.findIndex((g) => g.id === goal.id));
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  const reached = goal.segments.filter((s) => s.status === 2).length;
  const complete = p.total > 0 && p.done === p.total;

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
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-extrabold text-muted uppercase hover:text-ink">
        <ArrowLeft size={16} strokeWidth={3} /> Home
      </Link>

      {/* Goal banner */}
      <header
        className="relative mt-4 overflow-hidden rounded-3xl p-5 text-white sm:p-7"
        style={{ background: color.bg, boxShadow: `0 6px 0 ${color.dark}` }}
      >
        <Mascot
          mood={complete ? "cheer" : "happy"}
          scarf={color.dark}
          className="animate-bob absolute -right-3 -bottom-8 h-32 w-32 sm:h-40 sm:w-40"
        />
        <div className="relative pr-24 sm:pr-36">
          <InlineText
            value={goal.title}
            label="Goal name"
            className="text-3xl font-black tracking-tight hover:!bg-white/15 sm:text-4xl"
            onSave={(title) => update(goal.id, (g) => void (g.title = title))}
          />
          {goal.description && <p className="mt-1 max-w-[52ch] font-semibold opacity-90">{goal.description}</p>}
          <div className="mt-4 flex items-center gap-3">
            <div className="h-5 flex-1 overflow-hidden rounded-full bg-black/20">
              <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-lg font-black">{pct}%</span>
          </div>
          <p className="mt-2 text-sm font-extrabold opacity-90">
            {p.done}/{p.total} tasks · {reached}/{goal.segments.length} milestones
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="gold" onClick={() => openRoll(goal.id)} disabled={!doable}>
              🎲 Roll here
            </Button>
            <Button variant="ghost" size="icon" className="!text-white hover:!bg-white/20" aria-label="Edit goal details" onClick={() => setEditing(true)}>
              <Pencil size={18} strokeWidth={3} />
            </Button>
            <Button variant="ghost" size="icon" className="!text-white hover:!bg-white/20" aria-label="Delete goal" onClick={() => setDeleting(true)}>
              <Trash2 size={18} strokeWidth={3} />
            </Button>
          </div>
        </div>
      </header>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-2xl font-black">Your path</h2>
          {goal.segments.length > 1 && <p className="text-sm font-bold text-muted">Drag to reorder</p>}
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
            <ol className="grid">
              {goal.segments.map((s, i) => (
                <li key={s.id}>
                  {i > 0 && <PathDots done={goal.segments[i - 1].status === 2} />}
                  {/* Cards swing left and right like a trail (on wider screens). */}
                  <div className={`sm:w-[90%] ${i % 2 ? "sm:ml-auto" : ""}`}>
                    <MilestoneCard goal={goal} segment={s} number={i + 1} current={s.id === current?.id} color={color} />
                  </div>
                </li>
              ))}
              {goal.segments.length > 0 && (
                <li className="text-center">
                  <PathDots done={complete} />
                  <span
                    className={`mx-auto grid h-20 w-20 place-items-center rounded-full text-4xl ${complete ? "animate-jump bg-xp shadow-[0_6px_0_var(--xp-dark)]" : "bg-surface-2 shadow-[0_6px_0_var(--line)] grayscale"}`}
                  >
                    🏆
                  </span>
                  <p className="mt-2 font-black text-muted">{complete ? "Goal complete!" : "Finish line"}</p>
                </li>
              )}
            </ol>
          </SortableContext>
          <DragOverlay>{dragId ? <Overlay goal={goal} dragId={dragId} /> : null}</DragOverlay>
        </DndContext>

        {!goal.segments.length && (
          <div className="card p-6 text-center">
            <Mascot mood="think" className="mx-auto h-24 w-24" />
            <p className="mt-2 font-bold text-muted">
              Split this goal into 3 to 5 milestones, like checkpoints on a trail. Then add tiny tasks to each.
            </p>
          </div>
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
            <Plus size={18} strokeWidth={3} /> Milestone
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

/** Dotted trail between two milestones; mint once the one above is done. */
function PathDots({ done }: { done: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5 py-2" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: done ? "var(--done)" : "var(--line)" }} />
      ))}
    </div>
  );
}
