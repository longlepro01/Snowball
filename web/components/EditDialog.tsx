"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Dialog, Field, inputClass } from "./ui/Dialog";

/** Title + description form, used for goals, segments and tasks. */
export function EditDialog({
  open,
  onClose,
  heading,
  initial = { title: "", description: "" },
  submitLabel = "Save",
  onSave,
  onDelete,
  children,
}: {
  open: boolean;
  onClose: () => void;
  heading: string;
  initial?: { title: string; description: string };
  submitLabel?: string;
  onSave: (title: string, description: string, form: FormData) => boolean | void;
  onDelete?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={heading}>
      {/* key resets the fields each time the dialog opens */}
      <EditForm key={String(open)} {...{ initial, submitLabel, onSave, onDelete, onClose, children }} />
    </Dialog>
  );
}

function EditForm({
  initial,
  submitLabel,
  onSave,
  onDelete,
  onClose,
  children,
}: {
  initial: { title: string; description: string };
  submitLabel: string;
  onSave: (title: string, description: string, form: FormData) => boolean | void;
  onDelete?: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        const ok = onSave(title.trim(), description.trim(), new FormData(e.currentTarget));
        if (ok !== false) onClose();
      }}
    >
      <Field label="Title">
        <input
          className={inputClass}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          autoFocus
        />
      </Field>
      <Field label="Description">
        <textarea
          className={`${inputClass} min-h-24 resize-y`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional"
        />
      </Field>
      {children}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {onDelete && (
          <Button variant="ghost" className="mr-auto !text-accent" onClick={onDelete}>
            Delete
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  heading,
  message,
  confirmLabel = "Delete",
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  heading: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={heading}>
      <p className="text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="danger"
          autoFocus
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
