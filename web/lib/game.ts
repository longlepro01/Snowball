// The game layer: points, levels and badges.
// Everything here is worked out from the save file (finished tasks,
// milestones, goals), so nothing new is stored and the CLI file is unchanged.
import { goalProgress, momentum } from "./logic";
import type { Goal } from "./types";

export const XP = { task: 10, milestone: 50, goal: 200 } as const;

export function totalXp(goals: Goal[]): number {
  let xp = 0;
  for (const g of goals) {
    for (const s of g.segments) {
      xp += s.tasks.filter((t) => t.done).length * XP.task;
      if (s.status === 2) xp += XP.milestone;
    }
    const p = goalProgress(g);
    if (p.total && p.done === p.total) xp += XP.goal;
  }
  return xp;
}

/** XP needed to reach a level: 0, 100, 300, 600, 1000, ... (gets slower each level). */
const levelStart = (level: number) => 50 * (level - 1) * level;

export interface LevelInfo {
  level: number;
  into: number; // XP earned inside this level
  span: number; // XP this level needs in total
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  while (xp >= levelStart(level + 1)) level++;
  return { level, into: xp - levelStart(level), span: levelStart(level + 1) - levelStart(level) };
}

export const LEVEL_TITLES = [
  "Snowflake",
  "Snowball",
  "Snow Pal",
  "Snowdrift",
  "Avalanche",
  "Glacier",
  "Ice Giant",
  "Blizzard",
  "Polar Legend",
];
export const levelTitle = (level: number) =>
  LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1];

// ------------------------------------------------------------------ badges

export interface Badge {
  id: string;
  emoji: string;
  name: string;
  hint: string;
  earned: boolean;
}

export function badges(goals: Goal[]): Badge[] {
  const m = momentum(goals);
  const milestones = goals.flatMap((g) => g.segments).filter((s) => s.status === 2).length;
  const goalsDone = goals.filter((g) => {
    const p = goalProgress(g);
    return p.total && p.done === p.total;
  }).length;
  const level = levelInfo(totalXp(goals)).level;
  const b = (id: string, emoji: string, name: string, hint: string, earned: boolean): Badge => ({
    id, emoji, name, hint, earned,
  });
  return [
    b("first", "🌱", "First step", "Finish your first task", m.total >= 1),
    b("ten", "🔟", "Warmed up", "Finish 10 tasks", m.total >= 10),
    b("fifty", "⛄", "Snowman", "Finish 50 tasks", m.total >= 50),
    b("hundred", "🏔️", "Mountain", "Finish 100 tasks", m.total >= 100),
    b("busy", "⚡", "Busy day", "Finish 5 tasks in one day", m.today >= 5 || m.days.some((d) => d >= 5)),
    b("streak3", "🔥", "On fire", "Keep a 3-day streak", m.streak >= 3),
    b("streak7", "🌟", "Week warrior", "Keep a 7-day streak", m.streak >= 7),
    b("milestone", "🏁", "Checkpoint", "Reach your first milestone", milestones >= 1),
    b("goal", "🏆", "Champion", "Complete a whole goal", goalsDone >= 1),
    b("level5", "🚀", "Avalanche", "Reach level 5", level >= 5),
  ];
}

// --------------------------------------------------------------- colours

/** Each goal gets a bright colour by its position, so lists look playful. */
export const GOAL_COLORS = [
  { bg: "#5b6cff", dark: "#3f4fd6", soft: "#e6e9ff" }, // periwinkle
  { bg: "#ff5fa2", dark: "#d93d7f", soft: "#ffe4f0" }, // bubblegum
  { bg: "#20c997", dark: "#12a57b", soft: "#dcf8ee" }, // mint
  { bg: "#ff9f1c", dark: "#d97f00", soft: "#fff0d9" }, // tangerine
  { bg: "#a35bff", dark: "#8139e0", soft: "#f1e6ff" }, // grape
  { bg: "#14b8e6", dark: "#0b93bb", soft: "#ddf5fc" }, // lagoon
];
export const goalColor = (index: number) => GOAL_COLORS[((index % GOAL_COLORS.length) + GOAL_COLORS.length) % GOAL_COLORS.length];
