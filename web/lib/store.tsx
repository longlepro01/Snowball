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
import { arrayMove, goalProgress, newId, statusFor } from "./logic";
import { loadLocal, saveLocal, sampleGoals } from "./storage";
import type { Goal } from "./types";

interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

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
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Latest goals, readable from callbacks without re-creating them.
  const goalsRef = useRef<Goal[]>([]);

  // localStorage only exists in the browser, so load after mount.
  useEffect(() => {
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

      // Celebrate milestones and goals that this change completed.
      const wasDone = new Set(before.segments.filter((s) => s.status === 2).map((s) => s.id));
      const reached = after.segments.filter((s) => s.status === 2 && !wasDone.has(s.id));
      const gp = goalProgress(after), gpBefore = goalProgress(before);
      if (gp.total && gp.done === gp.total && gpBefore.done < gpBefore.total) {
        undoMessage = `🎉 Goal complete: “${after.title}”!`;
      } else if (reached.length) {
        undoMessage = `🏁 Milestone reached: “${reached[0].title}”`;
      }

      if (undoMessage) {
        notify(undoMessage, () => {
          const cur = goalsRef.current;
          const i = cur.findIndex((g) => g.id === goalId);
          if (i >= 0) commit(cur.map((g, j) => (j === i ? before : g)));
        });
      }
    },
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
      toast,
      notify,
      dismissToast: () => setToast(null),
    }),
    [ready, goals, addGoal, update, removeGoal, reorderGoals, importGoals, loadSample, roll, toast, notify],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSnowball() {
  const store = useContext(Ctx);
  if (!store) throw new Error("useSnowball must be used inside SnowballProvider");
  return store;
}
