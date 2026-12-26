"use client";

import { Volume2, VolumeX } from "lucide-react";
import { levelInfo, levelTitle, totalXp } from "@/lib/game";
import { momentum } from "@/lib/logic";
import { useSnowball } from "@/lib/store";

/** Top bar: streak flame, daily goal ring, level and points bar, sound toggle. */
export function Hud() {
  const { goals, prefs, setPrefs } = useSnowball();
  const m = momentum(goals);
  const xp = totalXp(goals);
  const lv = levelInfo(xp);

  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <div
        className={`flex items-center gap-1 rounded-2xl px-2.5 py-1.5 font-black ${m.streak ? "text-flame" : "text-muted"}`}
        title={m.streak ? `${m.streak}-day streak` : "No streak yet. Finish a task today!"}
      >
        <span className={`text-2xl ${m.streak ? "animate-flicker" : "grayscale"}`}>🔥</span>
        <span className="text-lg">{m.streak}</span>
      </div>

      <DailyRing done={m.today} goal={prefs.dailyGoal} />

      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-sm font-black text-white shadow-[0_3px_0_var(--brand-dark)] sm:hidden"
        title={`Level ${lv.level}: ${lv.into}/${lv.span} XP`}
      >
        {lv.level}
      </span>
      <div className="hidden min-w-40 flex-1 items-center gap-2 sm:flex" title={`${xp} points in total`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-sm font-black text-white shadow-[0_3px_0_var(--brand-dark)]">
          {lv.level}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between text-xs font-extrabold">
            <span className="truncate">{levelTitle(lv.level)}</span>
            <span className="text-muted">
              {lv.into}/{lv.span} XP
            </span>
          </div>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-xp transition-[width] duration-700 ease-out"
              style={{ width: `${(lv.into / lv.span) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPrefs({ sound: !prefs.sound })}
        aria-label={prefs.sound ? "Turn sound off" : "Turn sound on"}
        aria-pressed={prefs.sound}
        className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink"
      >
        {prefs.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
      </button>
    </div>
  );
}

export function DailyRing({ done, goal, size = 40 }: { done: number; goal: number; size?: number }) {
  const r = 16, c = 2 * Math.PI * r;
  const pct = Math.min(1, done / goal);
  const closed = done >= goal;
  return (
    <div className="flex items-center gap-1.5" title={`Daily goal: ${Math.min(done, goal)} of ${goal} tasks`}>
      <svg viewBox="0 0 40 40" width={size} height={size} className="-rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="6" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke={closed ? "var(--done)" : "var(--xp)"}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset .7s ease-out" }}
        />
        {closed && (
          <text x="20" y="25" textAnchor="middle" fontSize="15" fontWeight="900" fill="var(--done)" transform="rotate(90 20 20)">
            ✓
          </text>
        )}
      </svg>
      <span className="text-sm font-black">
        {Math.min(done, goal)}/{goal}
      </span>
    </div>
  );
}
