"use client";

// App state in one React context. Every change goes through `update`,
// which copies the goal, applies the change, recalculates segment status
// and saves to localStorage, the same "save on every change" rule as the CLI.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { levelInfo, totalXp } from "./game";
import { arrayMove, goalProgress, momentum, newId, statusFor } from "./logic";
import { playSound, type SoundKind } from "./sound";
import { loadLocal, saveLocal, sampleGoals } from "./storage";
import type { Goal } from "./types";

interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

/** A moment to celebrate on screen (and with sound, if on). */
export interface Celebration {
  id: number;
  kind: "task" | "milestone" | "goal" | "level" | "daily";
  xp: number; // points gained by this change
  title?: string; // milestone, goal or level title
  level?: number;
  combo: number; // tasks finished in a row, each within 90 s of the last
}

export interface Prefs {
  dailyGoal: number; // tasks per day
  sound: boolean;
  dailyCelebrated: string; // "YYYY-MM-DD" of the last daily-goal party
}

const PREFS_KEY = "snowball.prefs";
const DEFAULT_PREFS: Prefs = { dailyGoal: 3, sound: false, dailyCelebrated: "" };

interface Store {
  ready: boolean;
  goals: Goal[];
  addGoal: (title: string, description: string, milestones?: string[]) => Goal;
  update: (goalId: string, change: (g: Goal) => void, undoMessage?: string) => void;
  removeGoal: (goalId: string) => void;
  /** Drag and drop: put goal `activeId` where goal `overId` is. */
  reorderGoals: (activeId: string, overId: string) => void;
  importGoals: (incoming: Goal[]) => { added: number; replaced: number };
  loadSample: () => void;
  // Roll is opened from the sidebar and from goal pages.
  roll: { open: boolean; goalId?: string };
  openRoll: (goalId?: string) => void;
  closeRoll: () => void;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  celebrations: Celebration[];
  dismissCelebration: (id: number) => void;
  sfx: (kind: SoundKind) => void;
  toast: Toast | null;
  notify: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
}

const Ctx = createContext<Store | null>(null);

const clone = <T,>(v: T): T => structuredClone(v);

export function SnowballProvider({ children }: { children: React.ReactNode }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [ready, setReady] = useState(false);
  const [roll, setRoll] = useState<{ open: boolean; goalId?: string }>({ open: false });
  const [toast, setToast] = useState<Toast | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const prefsRef = useRef<Prefs>(DEFAULT_PREFS);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const combo = useRef({ count: 0, last: 0 });
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Latest goals, readable from callbacks without re-creating them.
  const goalsRef = useRef<Goal[]>([]);

  // localStorage only exists in the browser, so load after mount.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      prefsRef.current = { ...DEFAULT_PREFS, ...saved };
      setPrefsState(prefsRef.current);
    } catch {}
    const loaded = loadLocal();
    goalsRef.current = loaded;
    setGoals(loaded);
    setReady(true);
  }, []);

  const commit = useCallback((next: Goal[]) => {
    goalsRef.current = next; // so two quick changes in a row both land
    setGoals(next);
    if (!saveLocal(next)) {
      setToast({ id: Date.now(), message: "Not saved: browser storage is full or blocked." });
    }
  }, []);

  const notify = useCallback((message: string, undo?: () => void) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, undo });
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    prefsRef.current = { ...prefsRef.current, ...p };
    setPrefsState(prefsRef.current);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefsRef.current));
    } catch {}
  }, []);

  const sfx = useCallback((kind: SoundKind) => {
    if (prefsRef.current.sound) playSound(kind);
  }, []);

  /**
   * Compare before and after a change and queue celebrations for anything
   * gained: points, a milestone, a whole goal, a new level, the daily goal.
   */
  function celebrate(listBefore: Goal[], listAfter: Goal[], gBefore: Goal, gAfter: Goal) {
    const xpBefore = totalXp(listBefore), xpAfter = totalXp(listAfter);
    if (xpAfter <= xpBefore) {
      if (xpAfter < xpBefore) sfx("undo");
      return;
    }
    const now = Date.now();
    combo.current.count = now - combo.current.last < 90_000 ? combo.current.count + 1 : 1;
    combo.current.last = now;

    const events: Celebration[] = [];
    const base = { xp: xpAfter - xpBefore, combo: combo.current.count };
    const wasDone = new Set(gBefore.segments.filter((s) => s.status === 2).map((s) => s.id));
    const reached = gAfter.segments.find((s) => s.status === 2 && !wasDone.has(s.id));
    const gp = goalProgress(gAfter), gpb = goalProgress(gBefore);
    if (gp.total && gp.done === gp.total && gpb.done < gpb.total) {
      events.push({ id: now, kind: "goal", title: gAfter.title, ...base });
    } else if (reached) {
      events.push({ id: now, kind: "milestone", title: reached.title, ...base });
    } else {
      events.push({ id: now, kind: "task", ...base });
    }

    const today = new Date().toDateString();
    const { dailyGoal, dailyCelebrated } = prefsRef.current;
    if (momentum(listAfter).today >= dailyGoal && dailyCelebrated !== today) {
      setPrefs({ dailyCelebrated: today });
      events.push({ id: now + 1, kind: "daily", ...base });
    }

    const lvBefore = levelInfo(xpBefore).level, lvAfter = levelInfo(xpAfter).level;
    if (lvAfter > lvBefore) events.push({ id: now + 2, kind: "level", level: lvAfter, ...base });

    const loudest = events.some((e) => e.kind === "level") ? "level"
      : events.some((e) => e.kind !== "task") ? "milestone" : "task";
    sfx(loudest);
    setCelebrations((c) => [...c, ...events]);
  }

  const update = useCallback<Store["update"]>(
    (goalId, change, undoMessage) => {
      const list = goalsRef.current;
      const index = list.findIndex((g) => g.id === goalId);
      if (index < 0) return;
      const before = list[index];
      const after = clone(before);
      change(after);
      after.segments.forEach((s) => (s.status = statusFor(s)));
      const next = list.map((g, i) => (i === index ? after : g));
      commit(next);

      celebrate(list, next, before, after);

      if (undoMessage) {
        notify(undoMessage, () => {
          const cur = goalsRef.current;
          const i = cur.findIndex((g) => g.id === goalId);
          if (i >= 0) commit(cur.map((g, j) => (j === i ? before : g)));
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, notify],
  );

  const addGoal = useCallback<Store["addGoal"]>(
    (title, description, milestones = []) => {
      const list = goalsRef.current;
      const goal: Goal = {
        id: newId(),
        title,
        description,
        orderIndex: (list.at(-1)?.orderIndex ?? 0) + 1,
        segments: milestones.map((t) => ({ id: newId(), title: t, description: "", status: 0, dueDate: "", tasks: [] })),
      };
      commit([...list, goal]);
      return goal;
    },
    [commit],
  );

  const removeGoal = useCallback<Store["removeGoal"]>(
    (goalId) => {
      const list = goalsRef.current;
      const index = list.findIndex((g) => g.id === goalId);
      if (index < 0) return;
      const removed = list[index];
      commit(list.filter((g) => g.id !== goalId));
      notify(`Deleted “${removed.title}”.`, () => {
        const cur = goalsRef.current;
        commit([...cur.slice(0, index), removed, ...cur.slice(index)]);
      });
    },
    [commit, notify],
  );

  const reorderGoals = useCallback<Store["reorderGoals"]>(
    (activeId, overId) => {
      const list = goalsRef.current;
      const from = list.findIndex((g) => g.id === activeId);
      const to = list.findIndex((g) => g.id === overId);
      if (from < 0 || to < 0 || from === to) return;
      commit(arrayMove(list, from, to).map((g, i) => ({ ...g, orderIndex: i + 1 })));
    },
    [commit],
  );

  const importGoals = useCallback<Store["importGoals"]>(
    (incoming) => {
      const next = [...goalsRef.current];
      let added = 0,
        replaced = 0;
      for (const g of incoming) {
        const i = next.findIndex((x) => x.id === g.id);
        if (i >= 0) {
          next[i] = g;
          replaced++;
        } else {
          next.push(g);
          added++;
        }
      }
      commit(next);
      return { added, replaced };
    },
    [commit],
  );

  const loadSample = useCallback(() => {
    commit([...goalsRef.current, ...sampleGoals()]);
  }, [commit]);

  const value = useMemo<Store>(
    () => ({
      ready,
      goals,
      addGoal,
      update,
      removeGoal,
      reorderGoals,
      importGoals,
      loadSample,
      roll,
      openRoll: (goalId) => setRoll({ open: true, goalId }),
      closeRoll: () => setRoll({ open: false }),
      prefs,
      setPrefs,
      celebrations,
      dismissCelebration: (id) => setCelebrations((c) => c.filter((e) => e.id !== id)),
      sfx,
      toast,
      notify,
      dismissToast: () => setToast(null),
    }),
    [ready, goals, addGoal, update, removeGoal, reorderGoals, importGoals, loadSample, roll, toast, notify, prefs, setPrefs, celebrations, sfx],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSnowball() {
  const store = useContext(Ctx);
  if (!store) throw new Error("useSnowball must be used inside SnowballProvider");
  return store;
}
