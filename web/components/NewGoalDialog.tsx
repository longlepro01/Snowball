"use client";

import { useRouter } from "next/navigation";
import { useSnowball } from "@/lib/store";
import { EditDialog } from "./EditDialog";
import { Field, inputClass } from "./ui/Dialog";

/** One step: name the goal and (optionally) its milestones, one per line. */
export function NewGoalDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const { addGoal } = useSnowball();
  const router = useRouter();
  return (
    <EditDialog
      open={open}
      onClose={onClose}
      heading="New goal"
      submitLabel="Create goal"
      onSave={(title, description, form) => {
        const milestones = String(form.get("milestones") ?? "")
          .split(/\r?\n/)
          .map((l) => l.replace(/^\s*([-*•]|\d+[.)])\s*/, "").trim())
          .filter(Boolean);
        const g = addGoal(title, description, milestones);
        router.push(`/goal?id=${encodeURIComponent(g.id)}`);
        onCreated?.();
      }}
    >
      <Field label="Milestones (optional, one per line)">
        <textarea
          name="milestones"
          className={`${inputClass} min-h-28 resize-y`}
          placeholder={"Learn hiragana\nLearn katakana\nOrder food in Japanese"}
        />
      </Field>
    </EditDialog>
  );
}
