// The rules of Snowball. A port of cli/src/helpers/goal_logic.cpp:
// pure functions, no React, no storage.
import type { Goal, Segment, SegmentStatus, Task, TaskRef } from "./types";

export interface Progress {
  done: number;
  total: number;
}

export const STATUS_LABEL: Record<SegmentStatus, string> = {
  0: "Not started",
  1: "In progress",
  2: "Done",
};

export const nowSeconds = () => Math.floor(Date.now() / 1000);

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function progressOf(tasks: Task[]): Progress {
  return { done: tasks.filter((t) => t.done).length, total: tasks.length };
}

export function goalProgress(goal: Goal): Progress {
  return progressOf(goal.segments.flatMap((s) => s.tasks));
}

export const percent = (p: Progress) =>
  p.total ? Math.round((p.done * 100) / p.total) : 0;

/** Status follows the tasks: none done = Not started, all done = Done. */
export function statusFor(segment: Segment): SegmentStatus {
  const p = progressOf(segment.tasks);
  if (!p.total || !p.done) return 0;
  return p.done === p.total ? 2 : 1;
}

/** Title of the unfinished task that must be done first, or "". */
export function blockingTask(segment: Segment, task: Task): Task | undefined {
  return segment.tasks.find(
    (o) => o.id !== task.id && !o.done && o.nextTaskId === task.id,
  );
}

/** Would linking from -> to create a loop (A -> B -> C -> A)? */
export function wouldLoop(segment: Segment, fromId: string, toId: string) {
  let id = toId;
  for (let i = 0; id && i <= segment.tasks.length; i++) {
    if (id === fromId) return true;
    id = segment.tasks.find((t) => t.id === id)?.nextTaskId ?? "";
  }
  return false;
}

/** Every task that is not done, not locked, and not in a Done segment. */
export function rollPool(goals: Goal[], goalId?: string): TaskRef[] {
  const pool: TaskRef[] = [];
  for (const goal of goals) {
    if (goalId && goal.id !== goalId) continue;
    for (const segment of goal.segments) {
      if (segment.status === 2) continue;
      for (const task of segment.tasks) {
        if (!task.done && !blockingTask(segment, task)) {
          pool.push({ goal, segment, task });
        }
      }
    }
  }
  return pool;
}

/** Random pick, avoiding the previous task when there is another choice. */
export function pickFrom(pool: TaskRef[], previousId?: string): TaskRef {
  const choices =
    pool.length > 1 ? pool.filter((r) => r.task.id !== previousId) : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}

// ---------------------------------------------------------------- momentum

/** Local calendar day number, safe across daylight-saving changes. */
function dayNumber(seconds: number) {
  const d = new Date(seconds * 1000);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round(midnight.getTime() / 86_400_000);
}

export interface Momentum {
  today: number;
  week: number; // last 7 days, today included
  streak: number;
  total: number;
  recent: TaskRef[]; // newest first, at most 5
  days: number[]; // tasks done on each of the last 14 days, oldest first
}

export function momentum(goals: Goal[]): Momentum {
  const today = dayNumber(nowSeconds());
  const active = new Set<number>();
  const done: TaskRef[] = [];
  const days = Array<number>(14).fill(0);
  let todayCount = 0,
    week = 0,
    total = 0;

  for (const goal of goals)
    for (const segment of goal.segments)
      for (const task of segment.tasks) {
        if (!task.done) continue;
        total++;
        if (!task.completedAt) continue; // old CLI data has no date
        const d = dayNumber(task.completedAt);
        active.add(d);
        if (d === today) todayCount++;
        if (d > today - 7) week++;
        if (d > today - 14 && d <= today) days[13 - (today - d)]++; // skip clock-skewed future dates
        done.push({ goal, segment, task });
      }

  // Nothing yet today? A streak that ended yesterday is still alive.
  let streak = 0;
  for (let d = active.has(today) ? today : today - 1; active.has(d); d--)
    streak++;

  done.sort((a, b) => b.task.completedAt - a.task.completedAt);
  return { today: todayCount, week, streak, total, recent: done.slice(0, 5), days };
}

// -------------------------------------------------------------- milestones

/** Today as "YYYY-MM-DD" in local time (never toISOString, which is UTC). */
export function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const isOverdue = (s: Segment) => !!s.dueDate && s.status !== 2 && s.dueDate < todayString();

/** The milestone to work on now: the first one that is not done. */
export const currentMilestone = (goal: Goal) => goal.segments.find((s) => s.status !== 2);

export function formatDate(ymd: string) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Move an item inside a list (returns a new array). */
export function arrayMove<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Move a task to a position in any milestone of the goal (mutates the goal).
 * Links only work inside one milestone, so a task that changes milestone
 * loses its links in both directions.
 */
export function moveTask(goal: Goal, taskId: string, toSegmentId: string, toIndex: number) {
  const from = goal.segments.find((s) => s.tasks.some((t) => t.id === taskId));
  const to = goal.segments.find((s) => s.id === toSegmentId);
  if (!from || !to) return;
  const index = from.tasks.findIndex((t) => t.id === taskId);
  const [task] = from.tasks.splice(index, 1);
  if (from !== to) {
    task.nextTaskId = "";
    from.tasks.forEach((t) => {
      if (t.nextTaskId === taskId) t.nextTaskId = "";
    });
  }
  to.tasks.splice(Math.max(0, Math.min(toIndex, to.tasks.length)), 0, task);
}
