"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * A modal built on the native <dialog> element: it traps focus,
 * closes on Escape and gives screen readers the right roles for free.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()} // click outside
      className={`card m-auto w-[calc(100%-24px)] p-0 text-ink shadow-2xl ${wide ? "max-w-lg" : "max-w-md"}`}
    >
      {open && (
        <div className="animate-pop p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="text-2xl font-black">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-m-2 rounded-xl p-2 text-muted hover:bg-surface-2 hover:text-ink"
            >
              <X size={22} strokeWidth={3} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-extrabold">
      {label}
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-2xl border-2 border-line bg-surface-2 px-4 py-3 text-base font-semibold text-ink placeholder:font-semibold placeholder:text-muted focus:border-brand focus:outline-none";
