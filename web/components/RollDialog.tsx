"use client";

import { Check, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { nowSeconds, pickFrom, rollPool } from "@/lib/logic";
import { useSnowball } from "@/lib/store";
import { Button } from "./ui/Button";
import { Dialog } from "./ui/Dialog";

interface Pick {
  goalId: string;
  segmentId: string;
  taskId: string;
}

export function RollDialog() {
  const { goals, roll, closeRoll, update } = useSnowball();
  const [pick, setPick] = useState<Pick | null>(null);
  const [spin, setSpin] = useState(0); // bumps to replay the card animation

  const pool = rollPool(goals, roll.goalId);

  const reroll = (previousId?: string) => {
    const p = rollPool(goals, roll.goalId);
    if (!p.length) return setPick(null);
    const r = pickFrom(p, previousId);
    setPick({ goalId: r.goal.id, segmentId: r.segment.id, taskId: r.task.id });
    setSpin((n) => n + 1);
  };

  // New pick every time the dialog opens.
  useEffect(() => {
    if (roll.open) reroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll.open, roll.goalId]);

  const current = pick && pool.find((r) => r.task.id === pick.taskId);
  const scopeTitle = roll.goalId ? goals.find((g) => g.id === roll.goalId)?.title : undefined;

  const markDone = () => {
    if (!current) return;
    const { goal, segment, task } = current;
    update(
      goal.id,
      (g) => {
        const t = g.segments.find((s) => s.id === segment.id)?.tasks.find((t) => t.id === task.id);
        if (t) {
          t.done = true;
          t.completedAt = nowSeconds();
        }
      },
      `“${task.title}” done. The snowball grows.`,
    );
    closeRoll();
  };

  return (
    <Dialog open={roll.open} onClose={closeRoll} title={scopeTitle ? `Roll in ${scopeTitle}` : "Roll a task"} wide>
      {!current ? (
        <div className="grid gap-4">
          <p className="text-muted">
            Nothing to roll. Add some tasks to your milestones
            {scopeTitle ? " in this goal" : ""} first.
          </p>
          <Button variant="primary" className="justify-self-end" onClick={closeRoll}>
            OK
          </Button>
        </div>
      ) : (
        <div className="grid gap-5">
          <div
            key={spin}
            className="animate-[pop_.35s_ease-out] rounded-2xl bg-brand p-6 text-brand-ink"
          >
            <p className="text-sm opacity-80">
              {current.goal.title} › {current.segment.title}
            </p>
            <p className="mt-2 text-2xl font-bold leading-tight sm:text-3xl">{current.task.title}</p>
            {current.task.description && <p className="mt-2 opacity-85">{current.task.description}</p>}
          </div>
          <p className="text-sm text-muted">
            {pool.length} doable task{pool.length === 1 ? "" : "s"} in the pool. Aim for about five minutes.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => reroll(current.task.id)} disabled={pool.length < 2}>
              <RefreshCw size={18} /> Reroll
            </Button>
            <Button variant="accent" onClick={markDone} autoFocus>
              <Check size={18} /> Done
            </Button>
          </div>
        </div>
      )}
      <style>{`@keyframes pop{from{transform:scale(.94);opacity:.4}to{transform:none;opacity:1}}`}</style>
    </Dialog>
  );
}
