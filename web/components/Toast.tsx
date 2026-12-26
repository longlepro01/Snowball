"use client";

import { useSnowball } from "@/lib/store";

export function Toast() {
  const { toast, dismissToast } = useSnowball();
  if (!toast) return null;
  return (
    <div
      role="status"
      key={toast.id}
      className="animate-pop fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-5 font-bold text-bg shadow-xl"
    >
      <span>{toast.message}</span>
      {toast.undo && (
        <button
          type="button"
          className="h-10 rounded-xl px-4 font-black text-xp uppercase hover:bg-white/10"
          onClick={() => {
            toast.undo?.();
            dismissToast();
          }}
        >
          Undo
        </button>
      )}
    </div>
  );
}
