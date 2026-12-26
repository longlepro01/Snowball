"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CalendarDays, Check, ChevronDown, Lock, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  blockingTask,
  formatDate,
  isOverdue,
  nowSeconds,
  progressOf,
  STATUS_LABEL,
  wouldLoop,
} from "@/lib/logic";
import { normTask } from "@/lib/storage";
import { useSnowball } from "@/lib/store";
import type { Goal, Segment, Task } from "@/lib/types";
import { DragHandle, Sortable } from "./dnd";
import { ConfirmDialog, EditDialog } from "./EditDialog";
import { InlineText } from "./InlineText";
import { Button } from "./ui/Button";
import { Field, inputClass } from "./ui/Dialog";

const pill = ["bg-surface-2 text-muted", "bg-brand-soft text-brand", "bg-done/15 text-done"];

/** One milestone: drag handle, rename in place, tasks you can drag between milestones. */
export function MilestoneCard({
  goal,
  segment,
  number,
  current,
  color,
}: {
  goal: Goal;
  segment: Segment;
  number: number;
  current: boolean;
  color: { bg: string; dark: string; soft: string };
}) {
  const { update } = useSnowball();
  // Only the milestone you're on starts open; the path stays short.
  const [collapsed, setCollapsed] = useState(!current);
  // Open the milestone you move on to; fold one away a moment after it's done.
  useEffect(() => {
    if (current) setCollapsed(false);
  }, [current]);
  useEffect(() => {
    if (segment.status !== 2) return;
    const t = setTimeout(() => setCollapsed(true), 1200);
    return () => clearTimeout(t);
  }, [segment.status]);
  const [menu, setMenu] = useState(false);
  const [details, setDetails] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const p = progressOf(segment.tasks);
  const overdue = isOverdue(segment);

  const changeSeg = (fn: (s: Segment) => void, undo?: string) =>
    update(
      goal.id,
      (g) => {
        const s = g.segments.find((x) => x.id === segment.id);
        if (s) fn(s);
      },
      undo,
    );

  const addTasks = (titles: string[]) => {
    const clean = titles.map((t) => t.trim()).filter(Boolean);
    if (clean.length) changeSeg((s) => s.tasks.push(...clean.map((title) => normTask({ title }))));
  };

  return (
    <Sortable id={`m:${segment.id}`}>
      {(handle) => (
        <article
          id={`milestone-${segment.id}`}
          className="card scroll-mt-24 transition"
          style={current ? { borderColor: color.bg } : undefined}
        >
          <header className="flex items-center gap-1 p-3 pr-2 sm:p-4 sm:pr-3">
            <DragHandle label={segment.title} {...handle} />
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Show tasks" : "Hide tasks"}
              aria-expanded={!collapsed}
              className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl font-black transition active:translate-y-1 ${current && segment.status !== 2 ? "animate-pulse-ring" : ""}`}
              style={
                segment.status === 2
                  ? { background: "var(--done)", color: "#fff", boxShadow: "0 5px 0 var(--done-dark)" }
                  : current
                    ? { background: color.bg, color: "#fff", boxShadow: `0 5px 0 ${color.dark}` }
                    : { background: "var(--surface-2)", color: "var(--muted)", boxShadow: "0 5px 0 var(--line)" }
              }
            >
              {segment.status === 2 ? "★" : current ? "▶" : number}
            </button>
            <div className="ml-3 min-w-0 flex-1">
              <InlineText
                value={segment.title}
                label="Milestone name"
                className="text-xl font-black"
                onSave={(title) => changeSeg((s) => void (s.title = title))}
              />
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-lg px-2 py-0.5 font-black uppercase ${pill[segment.status]}`}>
                  {current && segment.status !== 2 ? "Current" : STATUS_LABEL[segment.status]}
                </span>
                {segment.dueDate && (
                  <span className={`inline-flex items-center gap-1 font-extrabold ${overdue ? "text-accent" : "text-muted"}`}>
                    <CalendarDays size={13} /> {overdue ? "Overdue · " : "Due "}
                    {formatDate(segment.dueDate)}
                  </span>
                )}
                <span className="font-extrabold text-muted">
                  {p.done}/{p.total} tasks
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Show tasks" : "Hide tasks"}
              className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-surface-2"
            >
              <ChevronDown size={18} className={`transition ${collapsed ? "-rotate-90" : ""}`} />
            </button>
            <div className="relative">
              <Button variant="ghost" size="icon" aria-label="Milestone options" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                <MoreHorizontal size={18} />
              </Button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl border border-line bg-surface p-1 shadow-xl">
                    <MenuItem icon={<Pencil size={16} />} onClick={() => { setMenu(false); setDetails(true); }}>
                      Details and date
                    </MenuItem>
                    <MenuItem icon={<Trash2 size={16} />} danger onClick={() => { setMenu(false); setDeleting(true); }}>
                      Delete milestone
                    </MenuItem>
                  </div>
                </>
              )}
            </div>
          </header>

          {!collapsed && (
            <div className="px-3 pb-3 sm:px-4 sm:pb-4">
              {segment.description && <p className="mb-3 ml-[4.25rem] text-sm text-muted">{segment.description}</p>}
              <div className="ml-[4.25rem] h-3 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%`, background: segment.status === 2 ? "var(--done)" : color.bg }} />
              </div>

              <SortableContext items={segment.tasks.map((t) => `t:${t.id}`)} strategy={verticalListSortingStrategy}>
                <ul className="mt-2 min-h-2">
                  {segment.tasks.map((t) => (
                    <li key={t.id}>
                      <TaskRow
                        task={t}
                        segment={segment}
                        onToggle={() =>
                          changeSeg((s) => {
                            const x = s.tasks.find((q) => q.id === t.id)!;
                            x.done = !x.done;
                            x.completedAt = x.done ? nowSeconds() : 0;
                          })
                        }
                        onRename={(title) => changeSeg((s) => void (s.tasks.find((q) => q.id === t.id)!.title = title))}
                        onDetails={() => setEditTask(t)}
                      />
                    </li>
                  ))}
                </ul>
              </SortableContext>
              {!segment.tasks.length && (
                <p className="ml-[4.25rem] py-2 text-sm text-muted">Drop tasks here, or add one below.</p>
              )}

              <form
                className="mt-1 ml-[4.25rem] flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTasks([taskTitle]);
                  setTaskTitle("");
                }}
              >
                <input
                  className={`${inputClass} py-2`}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  onPaste={(e) => {
                    // Paste a list (one task per line) to add them all at once.
                    const lines = e.clipboardData.getData("text").split(/\r?\n/).filter((l) => l.trim());
                    if (lines.length > 1) {
                      e.preventDefault();
                      addTasks(lines.map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s*/, "")));
                    }
                  }}
                  placeholder="Add a 5-minute task (paste a list to add many)"
                  aria-label={`New task in ${segment.title}`}
                />
                <Button type="submit" size="icon" variant="primary" aria-label="Add task" disabled={!taskTitle.trim()}>
                  <Plus size={18} />
                </Button>
              </form>
            </div>
          )}

          <EditDialog
            open={details}
            onClose={() => setDetails(false)}
            heading="Milestone details"
            initial={segment}
            onSave={(title, description, form) =>
              changeSeg((s) => {
                s.title = title;
                s.description = description;
                s.dueDate = String(form.get("dueDate") ?? "");
              })
            }
          >
            <Field label="Target date">
              <input type="date" name="dueDate" defaultValue={segment.dueDate} className={inputClass} />
            </Field>
          </EditDialog>
          <ConfirmDialog
            open={deleting}
            onClose={() => setDeleting(false)}
            heading="Delete milestone?"
            message={`“${segment.title}” and its ${p.total} task${p.total === 1 ? "" : "s"} will be deleted. You can undo right after.`}
            onConfirm={() =>
              update(goal.id, (g) => {
                g.segments = g.segments.filter((s) => s.id !== segment.id);
              }, "Milestone deleted.")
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
      )}
    </Sortable>
  );
}

function MenuItem({
  icon,
  danger,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface-2 ${danger ? "text-accent" : ""}`}
    >
      {icon} {children}
    </button>
  );
}

export function TaskRow({
  task,
  segment,
  onToggle,
  onRename,
  onDetails,
  overlay = false,
}: {
  task: Task;
  segment: Segment;
  onToggle?: () => void;
  onRename?: (title: string) => void;
  onDetails?: () => void;
  overlay?: boolean;
}) {
  const blocker = task.done ? undefined : blockingTask(segment, task);
  const row = (handle: React.HTMLAttributes<HTMLElement>) => (
    <div
      className={`group flex items-center gap-0.5 rounded-2xl pr-1 ${overlay ? "border-2 border-brand bg-surface shadow-xl" : "hover:bg-surface-2"}`}
    >
      <DragHandle label={task.title} {...handle} />
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Done: ${task.title}`}
        disabled={!!blocker}
        onClick={onToggle}
        className="grid h-12 w-11 shrink-0 place-items-center disabled:cursor-not-allowed"
      >
        <span
          className={`grid h-8 w-8 place-items-center rounded-xl border-[3px] transition ${task.done ? "animate-pop border-done bg-done text-white shadow-[0_3px_0_var(--done-dark)]" : blocker ? "border-line bg-surface-2" : "border-line bg-surface hover:scale-110 hover:border-done"}`}
        >
          {task.done ? <Check size={18} strokeWidth={4} /> : blocker ? <Lock size={14} className="text-muted" /> : null}
        </span>
      </button>
      <div className="min-w-0 flex-1 py-2">
        {onRename ? (
          <InlineText
            value={task.title}
            label="Task name"
            className={`block text-[17px] font-bold ${task.done ? "text-muted line-through" : ""}`}
            onSave={onRename}
          />
        ) : (
          <span className="block px-1.5 text-[17px] font-bold">{task.title}</span>
        )}
        {task.description && <span className="block px-1.5 text-sm text-muted">{task.description}</span>}
        {blocker && (
          <span className="block px-1.5 text-xs font-semibold text-accent">Unlocks after “{blocker.title}”</span>
        )}
      </div>
      {onDetails && (
        <Button variant="ghost" size="icon" aria-label={`Details: ${task.title}`} className="opacity-60 group-hover:opacity-100" onClick={onDetails}>
          <Pencil size={16} />
        </Button>
      )}
    </div>
  );
  return overlay ? row({}) : <Sortable id={`t:${task.id}`}>{(handle) => row(handle)}</Sortable>;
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
      heading="Task details"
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
