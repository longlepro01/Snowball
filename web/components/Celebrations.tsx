"use client";

import { useEffect, useMemo } from "react";
import { levelTitle } from "@/lib/game";
import { useSnowball, type Celebration } from "@/lib/store";
import { Mascot } from "./Mascot";
import { Button } from "./ui/Button";

/**
 * Shows queued celebrations one at a time:
 * small ones (a task) as a floating "+10 XP" with a combo badge,
 * big ones (milestone, goal, daily goal, level up) as a full-screen moment.
 */
export function Celebrations() {
  const { celebrations, dismissCelebration } = useSnowball();
  const small = celebrations.filter((c) => c.kind === "task");
  const big = celebrations.find((c) => c.kind !== "task");

  return (
    <>
      {small.map((c) => (
        <XpBurst key={c.id} c={c} onDone={() => dismissCelebration(c.id)} />
      ))}
      {big && <BigMoment key={big.id} c={big} onDone={() => dismissCelebration(big.id)} />}
    </>
  );
}

function XpBurst({ c, onDone }: { c: Celebration; onDone: () => void }) {
  // Run once per burst; onDone is a new function on every render.
  useEffect(() => {
    const t = setTimeout(onDone, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Confetti count={c.combo >= 3 ? 40 : 18} />
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-24 left-1/2 z-[60] flex flex-col items-center gap-1"
        style={{ animation: "float-up 1.4s ease-out forwards" }}
      >
        <span className="rounded-2xl bg-xp px-4 py-2 text-2xl font-black text-[#4a3500] shadow-[0_4px_0_var(--xp-dark)]">
          +{c.xp} XP
        </span>
        {c.combo >= 2 && (
          <span className="rounded-xl bg-pink px-3 py-1 text-sm font-black text-white shadow-[0_3px_0_var(--pink-dark)]">
            🔥 {c.combo} in a row!
          </span>
        )}
      </div>
    </>
  );
}

const BIG: Record<Exclude<Celebration["kind"], "task">, { emoji: string; head: string; button: string }> = {
  milestone: { emoji: "🏁", head: "Milestone reached!", button: "Keep rolling" },
  goal: { emoji: "🏆", head: "Goal complete!", button: "Amazing!" },
  daily: { emoji: "🎯", head: "Daily goal done!", button: "Nice!" },
  level: { emoji: "⭐", head: "Level up!", button: "Let's go" },
};

function BigMoment({ c, onDone }: { c: Celebration; onDone: () => void }) {
  const info = BIG[c.kind as keyof typeof BIG];
  const sub =
    c.kind === "level"
      ? `You are now level ${c.level}: ${levelTitle(c.level ?? 1)}.`
      : c.kind === "daily"
        ? "Your streak is safe for today. Come back tomorrow to keep it growing."
        : `“${c.title}”${c.kind === "goal" ? " is done. Every small task got you here." : " is done. On to the next one!"}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => (e.key === "Escape" || e.key === "Enter") && onDone();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={info.head}
      className="fixed inset-0 z-[70] grid place-items-center bg-[#12162b]/70 p-4 backdrop-blur-sm"
      onClick={onDone}
    >
      <Confetti count={120} />
      <div className="animate-pop card w-full max-w-sm p-8 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="relative mx-auto h-36 w-36">
          <Mascot mood="cheer" className="animate-jump h-full w-full" />
          <span className="absolute -top-2 -right-4 text-5xl">{info.emoji}</span>
        </div>
        <h2 className="mt-4 text-3xl font-black">{info.head}</h2>
        <p className="mt-2 text-muted">{sub}</p>
        <p className="mt-4 inline-block rounded-2xl bg-xp/20 px-4 py-2 text-lg font-black text-xp-dark">+{c.xp} XP</p>
        <Button variant={c.kind === "level" ? "gold" : "success"} size="lg" className="mt-6 w-full justify-center" onClick={onDone} autoFocus>
          {info.button}
        </Button>
      </div>
    </div>
  );
}

const CONFETTI_COLORS = ["#5b6cff", "#ff5fa2", "#20c997", "#ffc21a", "#ff7a1a", "#a35bff", "#14b8e6"];

/** Pieces of paper falling from the top. Pure CSS, removed with the parent. */
export function Confetti({ count }: { count: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        dx: `${(Math.random() - 0.5) * 200}px`,
        rot: `${Math.random() * 720 - 360}deg`,
        delay: Math.random() * 0.4,
        dur: 1.6 + Math.random() * 1.4,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 6 + Math.random() * 6,
        round: Math.random() > 0.6,
      })),
    [count],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[65] overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute top-0"
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.w * 1.6,
              borderRadius: p.round ? "50%" : 2,
              background: p.color,
              "--dx": p.dx,
              "--rot": p.rot,
              animation: `confetti-fall ${p.dur}s ${p.delay}s cubic-bezier(.2,.6,.4,1) forwards`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
