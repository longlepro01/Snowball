import { percent, type Progress } from "@/lib/logic";

export function ProgressBar({ p, className = "" }: { p: Progress; className?: string }) {
  const pct = percent(p);
  return (
    <div
      className={`h-2 overflow-hidden rounded-full bg-surface-2 ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${pct === 100 ? "bg-done" : "bg-brand"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
