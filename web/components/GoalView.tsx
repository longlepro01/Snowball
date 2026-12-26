"use client";

import { ArrowLeft, Dices, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { goalProgress, newId, rollPool } from "@/lib/logic";
import { useSnowball } from "@/lib/store";
import { ConfirmDialog, EditDialog } from "./EditDialog";
import { ProgressBar } from "./ProgressBar";
import { SegmentCard } from "./SegmentCard";
import { Button } from "./ui/Button";
import { inputClass } from "./ui/Dialog";

export function GoalView() {
  const id = useSearchParams().get("id") ?? "";
  const { goals, ready, update, removeGoal, openRoll } = useSnowball();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [segTitle, setSegTitle] = useState("");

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

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> Dashboard
      </Link>

      <header className="mt-4 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">{goal.title || "(untitled)"}</h1>
          {goal.description && <p className="mt-2 max-w-[60ch] text-muted">{goal.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="accent" onClick={() => openRoll(goal.id)} disabled={!doable}>
            <Dices size={18} /> Roll here
          </Button>
          <Button size="icon" aria-label="Edit goal" onClick={() => setEditing(true)}>
            <Pencil size={18} />
          </Button>
          <Button size="icon" aria-label="Delete goal" onClick={() => setDeleting(true)}>
            <Trash2 size={18} />
          </Button>
        </div>
      </header>

      <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-semibold">
            {p.done} of {p.total} tasks done
          </span>
          <span className="text-muted">
            {goal.segments.filter((s) => s.status === 2).length}/{goal.segments.length} segments complete
          </span>
        </div>
        <ProgressBar p={p} className="h-3" />
      </div>

      <section className="mt-8 grid gap-4">
        {goal.segments.map((s) => (
          <SegmentCard key={s.id} goal={goal} segment={s} />
        ))}

        {!goal.segments.length && (
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-muted">
            Break this goal into a few milestones, like chapters. Then add small tasks to each.
          </p>
        )}

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const title = segTitle.trim();
            if (!title) return;
            update(goal.id, (g) =>
              g.segments.push({ id: newId(), title, description: "", status: 0, tasks: [] }),
            );
            setSegTitle("");
          }}
        >
          <input
            className={inputClass}
            value={segTitle}
            onChange={(e) => setSegTitle(e.target.value)}
            placeholder="New segment, e.g. Hiragana reading"
            aria-label="New segment title"
          />
          <Button type="submit" variant="primary" disabled={!segTitle.trim()}>
            <Plus size={18} /> Add segment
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
          removeGoal(goal.id);
          router.push("/");
        }}
      />
    </div>
  );
}
