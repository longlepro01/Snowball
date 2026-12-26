// Same shapes as cli/include/models.h and the CLI's localSave.json,
// so a save file moves between the CLI and the web app unchanged.

export type SegmentStatus = 0 | 1 | 2; // NotStarted, InProgress, Done

export interface Task {
  id: string;
  title: string;
  description: string;
  done: boolean;
  /** When this task is done, the task with this id unlocks. "" = none. */
  nextTaskId: string;
  /** Epoch seconds when finished, 0 if not done. */
  completedAt: number;
}

/** Shown as a "milestone" in the web app. Stored as a segment for the CLI. */
export interface Segment {
  id: string;
  title: string;
  description: string;
  status: SegmentStatus;
  /** Optional target date, "YYYY-MM-DD" in local time. "" = none. */
  dueDate: string;
  tasks: Task[];
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  orderIndex: number;
  segments: Segment[];
}

export interface SaveFile {
  version: number;
  goals: Goal[];
}

/** A task found by Roll or the recent list, with its parents. */
export interface TaskRef {
  goal: Goal;
  segment: Segment;
  task: Task;
}
