"use client";

import { closestCenter, DndContext } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { CheckCircle2, Dices, Flag, Flame, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DragHandle, Sortable, useDragSensors } from "@/components/dnd";
import { NewGoalDialog } from "@/components/NewGoalDialog";
import { ProgressBar } from "@/components/ProgressBar";
import { SnowballArt } from "@/components/SnowballArt";
import { Button } from "@/components/ui/Button";
import { currentMilestone, formatDate, goalProgress, isOverdue, momentum, rollPool } from "@/lib/logic";
import { useSnowball } from "@/lib/store";

export default function Dashboard() {
  const { goals, ready, openRoll, loadSample, reorderGoals } = useSnowball();
  const sensors = useDragSensors();
  const [newOpen, setNewOpen] = useState(false);
  const m = momentum(goals);
  const doable = rollPool(goals).length;

  if (!ready) return null; // data lives in the browser; wait one frame for it

  const stats = [
    { label: "Done today", value: m.today },
    { label: "Last 7 days", value: m.week },
    { label: "Day streak", value: m.streak, icon: <Flame size={18} className="text-accent" /> },
    { label: "Tasks done", value: m.total },
  ];
  const maxDay = Math.max(1, ...m.days);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-brand text-brand-ink">
        <div className="grid items-center gap-6 p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-10">
          <div>
            <h1 className="pr-24 text-3xl font-bold tracking-tight sm:pr-0 sm:text-5xl">
              {m.total ? "Keep it rolling." : "Every big goal starts small."}
            </h1>
            <p className="mt-3 max-w-[46ch] text-white/80">
              {doable
                ? `${doable} small task${doable === 1 ? " is" : "s are"} ready. Roll one and finish it in five minutes.`
                : "Add a goal, split it into milestones, then add tasks you can finish in about five minutes."}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap">
              {stats.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center gap-1.5 text-3xl font-bold">
                    {s.value} {s.icon}
                  </div>
                  <div className="text-sm text-white/75">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button variant="accent" size="lg" onClick={() => openRoll()} disabled={!doable}>
                <Dices size={20} /> Roll a task
              </Button>
              <Button
                size="lg"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                onClick={() => setNewOpen(true)}
              >
                <Plus size={20} /> New goal
              </Button>
            </div>
          </div>
          <SnowballArt total={m.total} className="absolute top-3 right-3 h-24 w-24 sm:static sm:mx-auto sm:h-60 sm:w-60" />
        </div>
      </section>

      {!goals.length ? (
        <section className="mt-8 rounded-3xl border border-dashed border-line bg-surface p-8 text-center">
          <Sparkles className="mx-auto text-brand" />
          <h2 className="mt-3 text-xl font-bold">No goals yet</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">
            Start with your own goal, try two examples, or import the save file from the Snowball CLI with the
            Import button in the sidebar.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => setNewOpen(true)}>
              <Plus size={18} /> Create your first goal
            </Button>
            <Button onClick={loadSample}>Load two examples</Button>
          </div>
        </section>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Goals */}
          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">Your goals</h2>
              {goals.length > 1 && <p className="text-sm text-muted">Drag to reorder</p>}
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active, over }) => over && reorderGoals(String(active.id), String(over.id))}
            >
              <SortableContext items={goals.map((g) => g.id)} strategy={rectSortingStrategy}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {goals.map((g) => {
                    const p = goalProgress(g);
                    const next = currentMilestone(g);
                    const reached = g.segments.filter((s) => s.status === 2).length;
                    return (
                      <Sortable key={g.id} id={g.id} className="relative">
                        {(handle) => (
                          <>
                            <Link
                              href={`/goal?id=${encodeURIComponent(g.id)}`}
                              className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 pr-12 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-lg"
                            >
                              <h3 className="text-lg font-bold group-hover:text-brand">{g.title || "(untitled)"}</h3>
                              {g.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{g.description}</p>}
                              {next && (
                                <p className="mt-3 flex items-center gap-1.5 text-sm">
                                  <Flag size={14} className="shrink-0 text-brand" />
                                  <span className="truncate font-semibold">{next.title}</span>
                                  {next.dueDate && (
                                    <span className={`shrink-0 text-xs ${isOverdue(next) ? "font-semibold text-accent" : "text-muted"}`}>
                                      {formatDate(next.dueDate)}
                                    </span>
                                  )}
                                </p>
                              )}
                              <div className="mt-auto pt-5">
                                <ProgressBar p={p} />
                                <div className="mt-2 flex justify-between text-sm text-muted">
                                  <span>
                                    {p.done}/{p.total} tasks
                                  </span>
                                  <span>
                                    {reached}/{g.segments.length} milestones
                                  </span>
                                </div>
                              </div>
                            </Link>
                            <span className="absolute top-3 right-2">
                              <DragHandle label={g.title} {...handle} />
                            </span>
                          </>
                        )}
                      </Sortable>
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </section>

          {/* Activity */}
          <aside className="grid content-start gap-6">
            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="font-bold">Last 14 days</h2>
              <div className="mt-4 flex h-24 items-end gap-1" aria-label="Tasks done per day, last 14 days">
                {m.days.map((n, i) => (
                  <div
                    key={i}
                    title={`${n} task${n === 1 ? "" : "s"}`}
                    className={`flex-1 rounded-t-md ${i === 13 ? "bg-accent" : "bg-brand"} ${n ? "" : "opacity-15"}`}
                    style={{ height: `${n ? Math.max(12, (n / maxDay) * 100) : 6}%` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted">
                <span>2 weeks ago</span>
                <span>Today</span>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="font-bold">Recently done</h2>
              {m.recent.length ? (
                <ul className="mt-3 grid gap-3">
                  {m.recent.map((r) => (
                    <li key={r.task.id} className="flex gap-3">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-done" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{r.task.title}</p>
                        <p className="truncate text-xs text-muted">{r.goal.title}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted">Finished tasks show up here.</p>
              )}
            </section>
          </aside>
        </div>
      )}

      <NewGoalDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
