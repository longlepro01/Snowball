"use client";

import { useEffect, useRef, useState } from "react";
import { goalColor, XP } from "@/lib/game";
import { nowSeconds, pickFrom, rollPool } from "@/lib/logic";
import { useSnowball } from "@/lib/store";
import type { TaskRef } from "@/lib/types";
import { Mascot } from "./Mascot";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";

interface Pick {
  goalId: string;
  segmentId: string;
  taskId: string;
}
const toPick = (r: TaskRef): Pick => ({ goalId: r.goal.id, segmentId: r.segment.id, taskId: r.task.id });

/**
 * Roll as a slot machine: titles flicker past, slow down, then land.
 * The real pick is chosen first; the spin is only for show.
 */
export function RollDialog() {
  const { goals, roll, closeRoll, update, sfx } = useSnowball();
  const [pick, setPick] = useState<Pick | null>(null);
  const [reel, setReel] = useState<string>("");
  const [spinning, setSpinning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const pool = rollPool(goals, roll.goalId);

  const spin = (previousId?: string) => {
    timers.current.forEach(clearTimeout);
    const p = rollPool(goals, roll.goalId);
    if (!p.length) return setPick(null);
    const final = pickFrom(p, previousId);
    setPick(toPick(final));
    if (p.length < 2) return setSpinning(false);

    // 14 frames, each a little slower than the last.
    setSpinning(true);
    let t = 0;
    for (let i = 0; i < 14; i++) {
      t += 40 + i * i * 1.2; // about 1.5 s in total
      timers.current.push(
        setTimeout(() => {
          setReel(p[Math.floor(Math.random() * p.length)].task.title);
          sfx("tick");
        }, t),
      );
    }
    timers.current.push(setTimeout(() => setSpinning(false), t + 120));
  };

  useEffect(() => {
    if (roll.open) spin();
    const pending = timers.current; // same array for the dialog's life
    return () => pending.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll.open, roll.goalId]);

  const current = pick && pool.find((r) => r.task.id === pick.taskId);
  const scopeGoal = roll.goalId ? goals.find((g) => g.id === roll.goalId) : undefined;
  const colorIndex = current ? goals.findIndex((g) => g.id === current.goal.id) : 0;
  const color = goalColor(colorIndex);

  const markDone = () => {
    if (!current) return;
    const { goal, segment, task } = current;
    update(goal.id, (g) => {
      const t = g.segments.find((s) => s.id === segment.id)?.tasks.find((t) => t.id === task.id);
      if (t) {
        t.done = true;
        t.completedAt = nowSeconds();
      }
    });
    closeRoll();
  };

  return (
    <Dialog open={roll.open} onClose={closeRoll} title={scopeGoal ? `Roll: ${scopeGoal.title}` : "Roll a task"} wide>
      {!current ? (
        <div className="grid justify-items-center gap-4 text-center">
          <Mascot mood="think" className="h-28 w-28" />
          <p className="font-semibold text-muted">
            Nothing to roll yet. Add a few small tasks to your milestones{scopeGoal ? " in this goal" : ""}!
          </p>
          <Button variant="primary" onClick={closeRoll}>
            Got it
          </Button>
        </div>
      ) : (
        <div className="grid gap-5">
          <div
            className="relative overflow-hidden rounded-3xl p-6 text-white"
            style={{ background: spinning ? "var(--brand)" : color.bg, boxShadow: `0 6px 0 ${spinning ? "var(--brand-dark)" : color.dark}` }}
          >
            <Mascot mood={spinning ? "think" : "cheer"} className={`absolute -right-4 -bottom-6 h-28 w-28 opacity-95 ${spinning ? "animate-wiggle" : "animate-jump"}`} />
            <p className="text-sm font-extrabold uppercase opacity-85">
              {spinning ? "Rolling…" : `${current.goal.title} › ${current.segment.title}`}
            </p>
            <p
              key={spinning ? reel : current.task.id}
              className={`mt-2 min-h-[2.5em] pr-20 text-2xl leading-tight font-black sm:text-3xl ${spinning ? "opacity-80 blur-[0.5px]" : "animate-pop"}`}
            >
              {spinning ? reel : current.task.title}
            </p>
            {!spinning && current.task.description && <p className="mt-1 pr-20 font-semibold opacity-90">{current.task.description}</p>}
          </div>

          <div className="flex items-center justify-between gap-3 text-sm font-bold text-muted">
            <span>
              {pool.length} task{pool.length === 1 ? "" : "s"} in the pool
            </span>
            <span className="rounded-xl bg-xp/20 px-3 py-1 font-black text-xp-dark">+{XP.task} XP</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button onClick={() => spin(current.task.id)} disabled={spinning || pool.length < 2} className="justify-center">
              🎲 Reroll
            </Button>
            <Button variant="success" onClick={markDone} disabled={spinning} className="justify-center">
              ✓ Done!
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
