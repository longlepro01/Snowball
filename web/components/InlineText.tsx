"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Text you can rename in place: click it, type, Enter or click away to save,
 * Escape to cancel. Empty input keeps the old text.
 */
export function InlineText({
  value,
  onSave,
  className = "",
  label,
  placeholder = "(untitled)",
}: {
  value: string;
  onSave: (next: string) => void;
  className?: string;
  label: string;
  placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) ref.current?.select();
  }, [editing]);

  const finish = (save: boolean) => {
    setEditing(false);
    const next = draft.trim();
    if (save && next && next !== value) onSave(next);
  };

  if (editing) {
    return (
      <input
        ref={ref}
        aria-label={label}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") finish(true);
          if (e.key === "Escape") finish(false);
        }}
        className={`${className} -mx-1.5 w-full rounded-lg border border-brand bg-surface px-1.5 outline-none`}
      />
    );
  }

  return (
    <button
      type="button"
      title="Click to rename"
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={`${className} -mx-1.5 cursor-text rounded-lg px-1.5 text-left break-words hover:bg-surface-2`}
    >
      {value || <span className="text-muted">{placeholder}</span>}
    </button>
  );
}
