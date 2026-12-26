// Reading, cleaning and saving data. Mirrors cli/src/helpers/data_manager.cpp:
// missing fields and nulls get defaults, items without ids get new ones.
import { newId, statusFor } from "./logic";
import type { Goal, SaveFile, Segment, Task } from "./types";

const KEY = "snowball.v1";
export const SAVE_VERSION = 1;

type Loose = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown): Loose[] => (Array.isArray(v) ? v : []);

export function normTask(t: Loose): Task {
  return {
    id: str(t.id) || newId(),
    title: str(t.title),
    description: str(t.description),
    done: t.done === true,
    nextTaskId: str(t.nextTaskId),
    completedAt: Number(t.completedAt) || 0,
  };
}

export function normSegment(s: Loose): Segment {
  const segment: Segment = {
    id: str(s.id) || newId(),
    title: str(s.title),
    description: str(s.description),
    status: 0,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(str(s.dueDate)) ? str(s.dueDate) : "",
    tasks: arr(s.tasks).map(normTask),
  };
  segment.status = statusFor(segment);
  return segment;
}

export function normGoal(g: Loose, i = 0): Goal {
  return {
    id: str(g.id) || newId(),
    title: str(g.title),
    description: str(g.description),
    orderIndex: Number(g.orderIndex) || i + 1,
    segments: arr(g.segments).map(normSegment),
  };
}

/** Parse a CLI or web save file. Throws on invalid JSON. */
export function parseSave(text: string): Goal[] {
  const data = JSON.parse(text) as Loose;
  return arr(data?.goals).map(normGoal);
}

export function toSaveFile(goals: Goal[]): SaveFile {
  return {
    version: SAVE_VERSION,
    goals: goals.map((g, i) => ({ ...g, orderIndex: i + 1 })),
  };
}

export function loadLocal(): Goal[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseSave(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocal(goals: Goal[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(toSaveFile(goals)));
    return true;
  } catch {
    return false;
  }
}

export function downloadJson(goals: Goal[]) {
  const blob = new Blob([JSON.stringify(toSaveFile(goals), null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "localSave.json";
  a.click();
  URL.revokeObjectURL(url);
}

/** Example goals for the empty state. A function so ids are fresh each time. */
export const sampleGoals = (): Goal[] => [
  {
    title: "Learn Japanese",
    description: "Basic conversation and reading for a trip",
    segments: [
      { title: "Basic vocabulary", tasks: [{ title: "Learn greetings", description: "ohayō, konnichiwa, konbanwa" }, { title: "Numbers 1 to 10" }, { title: "Ten food words" }] },
      { title: "Hiragana", tasks: [{ title: "A-row: あ い う え お" }, { title: "Ka-row: か き く け こ" }, { title: "Write your name in hiragana" }] },
    ],
  },
  {
    title: "Run a 10K",
    description: "Build up from short runs",
    segments: [
      { title: "Base fitness", tasks: [{ title: "Lay out running clothes for tomorrow" }, { title: "Walk-run for 15 minutes" }, { title: "Find a 5 km route nearby" }] },
    ],
  },
].map((g, i) => normGoal(g as Loose, i));
