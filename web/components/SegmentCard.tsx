"use client";

import { Check, Lock, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { blockingTask, nowSeconds, progressOf, STATUS_LABEL, wouldLoop } from "@/lib/logic";
import { normTask } from "@/lib/storage";
import { useSnowball } from "@/lib/store";
import type { Goal, Segment, Task } from "@/lib/types";
import { ConfirmDialog, EditDialog } from "./EditDialog";
import { ProgressBar } from "./ProgressBar";
import { Button } from "./ui/Button";
import { Field, inputClass } from "./ui/Dialog";

const pill = ["bg-surface-2 text-muted", "bg-brand-soft text-brand", "bg-done/15 text-done"];

export function SegmentCard({ goal, segment }: { goal: Goal; segment: Segment }) {
  const { update } = useSnowball();
  const [taskTitle, setTaskTitle] = useState("");
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const p = progressOf(segment.tasks);

  // Change this segment inside its goal.
  const changeSeg = (fn: (s: Segment) => void, undo?: string) =>
    update(
      goal.id,
      (g) => {
        const s = g.segments.find((x) => x.id === segment.id);
        if (s) fn(s);
      },
      undo,
    );

  const toggle = (task: Task) =>
    changeSeg((s) => {
      const t = s.tasks.find((x) => x.id === task.id)!;
      t.done = !t.done;
      t.completedAt = t.done ? nowSeconds() : 0;
    });

  return (
    <article className="rounded-2xl border border-line bg-surface">
      <div className="flex items-start gap-3 p-5 pb-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold break-words">{segment.title || "(untitled)"}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill[segment.status]}`}>
              {STATUS_LABEL[segment.status]}
            </span>
          </div>
          {segment.description && <p className="mt-1 text-sm text-muted">{segment.description}</p>}
        </div>
        <span className="pt-1 text-sm text-muted">
          {p.done}/{p.total}
        </span>
        <div className="relative">
          <Button variant="ghost" size="icon" aria-label="Segment options" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <MoreHorizontal size={18} />
          </Button>
          {menu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-line bg-surface p-1 shadow-xl">
                <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface-2" onClick={() => { setMenu(false); setEditing(true); }}>
                  <Pencil size={16} /> Edit segment
                </button>
                <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-accent hover:bg-surface-2" onClick={() => { setMenu(false); setDeleting(true); }}>
                  <Trash2 size={16} /> Delete segment
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <ProgressBar p={p} className="mx-5 h-1.5" />

      <ul className="mt-2 px-2">
        {segment.tasks.map((t) => {
          const blocker = t.done ? undefined : blockingTask(segment, t);
          return (
            <li key={t.id} className="group flex items-center gap-1 rounded-xl px-1 hover:bg-surface-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                aria-label={`Done: ${t.title}`}
                disabled={!!blocker}
                onClick={() => toggle(t)}
                className="grid h-11 w-11 shrink-0 place-items-center disabled:cursor-not-allowed"
              >
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full border-2 transition ${t.done ? "border-done bg-done text-white" : blocker ? "border-line bg-surface-2" : "border-muted/60 hover:border-brand"}`}
                >
                  {t.done ? <Check size={14} strokeWidth={3} /> : blocker ? <Lock size={12} className="text-muted" /> : null}
                </span>
              </button>
              <button type="button" onClick={() => setEditTask(t)} className="min-w-0 flex-1 py-2.5 text-left">
                <span className={`block font-medium break-words ${t.done ? "text-muted line-through" : ""}`}>
                  {t.title || "(untitled)"}
                </span>
                {t.description && <span className="block text-sm text-muted">{t.description}</span>}
                {blocker && (
                  <span className="mt-0.5 block text-xs font-semibold text-accent">
                    Unlocks after “{blocker.title}”
                  </span>
                )}
              </button>
              <Button variant="ghost" size="icon" aria-label={`Edit ${t.title}`} className="opacity-60 group-hover:opacity-100" onClick={() => setEditTask(t)}>
                <Pencil size={16} />
              </Button>
            </li>
          );
        })}
      </ul>

      <form
        className="flex gap-2 p-4 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          const title = taskTitle.trim();
          if (!title) return;
          changeSeg((s) => s.tasks.push(normTask({ title })));
          setTaskTitle("");
        }}
      >
        <input
          className={`${inputClass} py-2`}
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          placeholder="Add a 5-minute task"
          aria-label={`New task in ${segment.title}`}
        />
        <Button type="submit" size="icon" variant="primary" aria-label="Add task" disabled={!taskTitle.trim()}>
          <Plus size={18} />
        </Button>
      </form>

      <EditDialog
        open={editing}
        onClose={() => setEditing(false)}
        heading="Edit segment"
        initial={segment}
        onSave={(title, description) =>
          changeSeg((s) => {
            s.title = title;
            s.description = description;
          })
        }
      />
      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        heading="Delete segment?"
        message={`“${segment.title}” and its ${p.total} task${p.total === 1 ? "" : "s"} will be deleted. You can undo right after.`}
        onConfirm={() =>
          update(goal.id, (g) => {
            g.segments = g.segments.filter((s) => s.id !== segment.id);
          }, "Segment deleted.")
        }
      />
      <TaskDialog
        segment={segment}
        task={editTask}
        onClose={() => setEditTask(null)}
        onSave={(task, title, description, afterId) => {
          if (afterId && wouldLoop(segment, afterId, task.id)) return "That link would make a loop.";
          changeSeg((s) => {
            const t = s.tasks.find((x) => x.id === task.id)!;
            t.title = title;
            t.description = description;
            // "Unlocks after X" is stored the CLI way: X.nextTaskId = this task.
            s.tasks.forEach((x) => {
              if (x.nextTaskId === task.id) x.nextTaskId = "";
            });
            if (afterId) s.tasks.find((x) => x.id === afterId)!.nextTaskId = task.id;
          });
        }}
        onDelete={(task) =>
          changeSeg((s) => {
            s.tasks = s.tasks.filter((x) => x.id !== task.id);
            s.tasks.forEach((x) => {
              if (x.nextTaskId === task.id) x.nextTaskId = "";
            });
          }, "Task deleted.")
        }
      />
    </article>
  );
}

function TaskDialog({
  segment,
  task,
  onClose,
  onSave,
  onDelete,
}: {
  segment: Segment;
  task: Task | null;
  onClose: () => void;
  onSave: (task: Task, title: string, description: string, afterId: string) => string | void;
  onDelete: (task: Task) => void;
}) {
  const [error, setError] = useState("");
  const others = task ? segment.tasks.filter((t) => t.id !== task.id) : [];
  const after = task ? segment.tasks.find((t) => t.nextTaskId === task.id)?.id ?? "" : "";

  return (
    <EditDialog
      open={!!task}
      onClose={() => {
        setError("");
        onClose();
      }}
      heading="Edit task"
      initial={task ?? undefined}
      onSave={(title, description, form) => {
        const msg = task && onSave(task, title, description, String(form.get("after") ?? ""));
        if (msg) {
          setError(msg);
          return false;
        }
        setError("");
      }}
      onDelete={() => {
        if (task) onDelete(task);
        onClose();
      }}
    >
      {others.length > 0 && (
        <Field label="Unlocks after">
          <select name="after" defaultValue={after} className={inputClass}>
            <option value="">Nothing, always doable</option>
            {others.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title || "(untitled)"}
              </option>
            ))}
          </select>
          <span className="text-xs font-normal text-muted">
            This task stays locked, and out of Roll, until that one is done.
          </span>
        </Field>
      )}
      {error && <p className="text-sm font-semibold text-accent">{error}</p>}
    </EditDialog>
  );
}
