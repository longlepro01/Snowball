"use client";

import { closestCenter, DndContext } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DragHandle, Sortable, useDragSensors } from "@/components/dnd";
import { DailyRing } from "@/components/Hud";
import { Mascot, type Mood } from "@/components/Mascot";
import { NewGoalDialog } from "@/components/NewGoalDialog";
import { Button } from "@/components/ui/Button";
import { badges, goalColor, levelInfo, levelTitle, totalXp } from "@/lib/game";
import { currentMilestone, formatDate, goalProgress, isOverdue, momentum, percent, rollPool } from "@/lib/logic";
import { useSnowball } from "@/lib/store";

const DAY = ["S", "M", "T", "W", "T", "F", "S"];

export default function Home() {
  const { goals, ready, openRoll, loadSample, reorderGoals, prefs, setPrefs } = useSnowball();
  const sensors = useDragSensors();
  const [newOpen, setNewOpen] = useState(false);
  if (!ready) return null; // data lives in the browser; wait one frame for it

  const m = momentum(goals);
  const doable = rollPool(goals).length;
  const lv = levelInfo(totalXp(goals));
  const allBadges = badges(goals);
  const earned = allBadges.filter((b) => b.earned).length;
  const dailyDone = m.today >= prefs.dailyGoal;

  // What Rolly says depends on how today is going.
  const [mood, line]: [Mood, string] = !goals.length
    ? ["happy", "Hi, I'm Rolly! Tell me a goal and we'll roll it into tiny tasks."]
    : dailyDone
      ? ["cheer", `Daily goal done! ${m.streak}-day streak. You're on fire!`]
      : m.today > 0
        ? ["happy", `${prefs.dailyGoal - m.today} more to hit today's goal. Keep rolling!`]
        : m.streak > 0
          ? ["think", `Your ${m.streak}-day streak needs one task today. Just five minutes!`]
          : ["sleepy", "Wake me up with one tiny task?"];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Rolly + roll */}
      <section className="card relative overflow-hidden p-5 sm:p-8">
        <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="relative mx-auto">
            <Mascot mood={mood} className="animate-bob h-36 w-36 sm:h-44 sm:w-44" />
          </div>
          <div>
            <div className="animate-pop relative inline-block rounded-3xl border-2 border-line bg-surface-2 px-5 py-3 text-lg font-extrabold sm:text-xl">
              {line}
              <span className="absolute top-1/2 -left-2.5 hidden h-4 w-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-line bg-surface-2 sm:block" />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="gold" size="xl" className="w-full justify-center sm:w-auto" onClick={() => openRoll()} disabled={!doable}>
                🎲 Roll a task
              </Button>
              <Button size="xl" className="w-full justify-center sm:w-auto" onClick={() => setNewOpen(true)}>
                <Plus strokeWidth={3} /> Goal
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <Stat emoji="🔥" value={m.streak} label="day streak" tint="text-flame" />
        <div className="card flex items-center gap-3 p-4">
          <DailyRing done={m.today} goal={prefs.dailyGoal} size={46} />
          <span className="text-xs leading-tight font-extrabold text-muted uppercase">daily goal</span>
        </div>
        <Stat emoji="⭐" value={lv.level} label={levelTitle(lv.level)} tint="text-xp-dark" />
        <Stat emoji="🏅" value={`${earned}/${allBadges.length}`} label="badges" tint="text-pink" />
      </section>

      {/* This week + daily goal setting */}
      <section className="card mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-lg font-black">This week</h2>
          <div className="mt-3 flex gap-2">
            {m.days.slice(7).map((n, i) => {
              const date = new Date();
              date.setDate(date.getDate() - (6 - i));
              const isToday = i === 6;
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-full text-lg ${n ? "bg-flame text-white shadow-[0_3px_0_var(--flame-dark)]" : "bg-surface-2"} ${isToday ? "ring-2 ring-brand ring-offset-2 ring-offset-surface" : ""}`}
                    title={`${n} task${n === 1 ? "" : "s"}`}
                  >
                    {n ? "🔥" : ""}
                  </span>
                  <span className={`text-xs font-black ${isToday ? "text-brand" : "text-muted"}`}>{DAY[date.getDay()]}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <p className="text-sm font-extrabold text-muted uppercase">Daily goal</p>
          <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Daily goal">
            {[1, 3, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={prefs.dailyGoal === n}
                onClick={() => setPrefs({ dailyGoal: n, dailyCelebrated: "" })}
                className={`rounded-2xl border-2 px-4 py-2 font-black transition ${prefs.dailyGoal === n ? "border-brand bg-brand-soft text-brand" : "border-line hover:bg-surface-2"}`}
              >
                {n} {["", "Chill", "", "Steady", "", "Intense"][n]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Goals */}
      {!goals.length ? (
        <section className="card mt-5 p-8 text-center">
          <h2 className="text-2xl font-black">Start your first snowball</h2>
          <p className="mx-auto mt-2 max-w-md font-semibold text-muted">
            Pick something you want to get done. We&apos;ll split it into milestones and tiny tasks.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" onClick={() => setNewOpen(true)}>
              <Plus strokeWidth={3} /> Make a goal
            </Button>
            <Button size="lg" onClick={loadSample}>
              Try examples
            </Button>
          </div>
        </section>
      ) : (
        <section className="mt-8">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-black">My goals</h2>
            {goals.length > 1 && <p className="text-sm font-bold text-muted">Drag to reorder</p>}
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => over && reorderGoals(String(active.id), String(over.id))}
          >
            <SortableContext items={goals.map((g) => g.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-4 sm:grid-cols-2">
                {goals.map((g, i) => {
                  const p = goalProgress(g);
                  const pct = percent(p);
                  const next = currentMilestone(g);
                  const c = goalColor(i);
                  return (
                    <Sortable key={g.id} id={g.id} className="relative">
                      {(handle) => (
                        <>
                          <Link
                            href={`/goal?id=${encodeURIComponent(g.id)}`}
                            className="group block overflow-hidden rounded-3xl border-2 bg-surface transition hover:-translate-y-1"
                            style={{ borderColor: c.bg, borderBottomWidth: 6 }}
                          >
                            <div className="flex items-center gap-3 p-4 pr-14 text-white" style={{ background: c.bg }}>
                              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/25 text-xl font-black">
                                {pct === 100 ? "🏆" : (g.title.trim()[0] ?? "?").toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <h3 className="truncate text-xl font-black">{g.title || "(untitled)"}</h3>
                                <p className="text-sm font-bold opacity-90">
                                  {g.segments.filter((s) => s.status === 2).length}/{g.segments.length} milestones
                                </p>
                              </div>
                            </div>
                            <div className="p-4">
                              {next ? (
                                <p className="flex items-center gap-2 font-bold">
                                  <span>🚩</span>
                                  <span className="truncate">{next.title}</span>
                                  {next.dueDate && (
                                    <span className={`ml-auto shrink-0 rounded-lg px-2 py-0.5 text-xs font-black ${isOverdue(next) ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"}`}>
                                      {formatDate(next.dueDate)}
                                    </span>
                                  )}
                                </p>
                              ) : (
                                <p className="font-bold text-muted">{p.total ? "All milestones done! 🎉" : "Add your first milestone"}</p>
                              )}
                              <div className="mt-3 flex items-center gap-3">
                                <div className="h-4 flex-1 overflow-hidden rounded-full bg-surface-2">
                                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: c.bg }} />
                                </div>
                                <span className="text-sm font-black" style={{ color: c.dark }}>
                                  {pct}%
                                </span>
                              </div>
                            </div>
                          </Link>
                          <span className="absolute top-3 right-2 text-white [&_button]:text-white/80 [&_button:hover]:bg-white/20">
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
      )}

      {/* Badges */}
      <section className="mt-8 mb-6">
        <h2 className="mb-4 text-2xl font-black">Badges</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {allBadges.map((b) => (
            <div key={b.id} className={`card p-4 text-center ${b.earned ? "" : "opacity-55"}`} title={b.hint}>
              <div className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl text-3xl ${b.earned ? "bg-xp/25" : "bg-surface-2 grayscale"}`}>
                {b.earned ? b.emoji : "🔒"}
              </div>
              <p className="mt-2 font-black">{b.name}</p>
              <p className="text-xs font-semibold text-muted">{b.hint}</p>
            </div>
          ))}
        </div>
      </section>

      <NewGoalDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}

function Stat({ emoji, value, label, tint }: { emoji: string; value: number | string; label: string; tint: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="text-3xl">{emoji}</span>
      <div className="min-w-0">
        <p className={`text-2xl leading-none font-black ${tint}`}>{value}</p>
        <p className="truncate text-xs font-extrabold text-muted uppercase">{label}</p>
      </div>
    </div>
  );
}
