# Snowball web

Browser version of Snowball, built with Next.js (App Router), TypeScript and Tailwind CSS.

## Run

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in web/out/, host it anywhere
```

## Using it

- **New goal:** name it and list its milestones, one per line, in one step.
- **Milestones:** checkpoints on the way to a goal, with an optional target date. The goal page shows
  them as a roadmap; the first one not done is marked Current, and finishing one shows a toast.
- **Tasks:** type and press Enter, or paste a list to add one task per line. Click any name to rename it.
- **Drag and drop:** grab a handle to reorder goals (sidebar or dashboard), milestones and tasks,
  or drop a task on another milestone to move it there. Works with mouse, touch and keyboard
  (focus a handle, Space, arrow keys, Space).

## Game layer

- **Points and levels:** +10 per task, +50 per milestone, +200 per goal. Levels get slower each time
  (100, 300, 600, 1000 points ...) and have names, from Snowflake to Polar Legend.
- **Daily goal** (1, 3 or 5 tasks) shown as a ring; meeting it keeps the streak going.
- **Streak flame**, **badges**, a **combo** counter for tasks finished within 90 seconds of each other.
- **Celebrations:** floating points and confetti for a task; a full-screen moment for a milestone,
  a goal, the daily goal or a level up. Optional sounds made with Web Audio (off until you turn them on).
- **Rolly**, the mascot, reacts to how your day is going.

Points, levels and badges are worked out from finished tasks, so the save file is unchanged.
Only the daily goal and sound setting are stored apart, in `localStorage` key `snowball.prefs`.

## How it works

- **Data** stays in the browser (`localStorage`, key `snowball.v1`). There is no server.
- **Import / Export** in the sidebar reads and writes the same JSON as `cli/data/localSave.json`,
  so you can move goals between the CLI and the web app.
- **Milestones are the CLI's segments.** The file keeps the `segments` key so both apps read it.
  A milestone's `dueDate` ("YYYY-MM-DD") is new; the CLI keeps it when it saves and shows it.
- **Rules** (`lib/logic.ts`) are a port of `cli/src/helpers/goal_logic.cpp`: segment status follows
  its tasks, linked tasks stay locked until the task before them is done, Roll picks from tasks that
  are not done and not locked, and momentum counts today, the last 7 days and the day streak.

## Files

```
app/layout.tsx        shell: provider, sidebar, Roll dialog, toast
app/page.tsx          dashboard
app/goal/page.tsx     one goal (/goal?id=...)
components/           UI (AppShell, Hud, Mascot, Celebrations, GoalView, MilestoneCard, RollDialog, NewGoalDialog, InlineText, dnd, ui/)
lib/types.ts          data shapes, same as cli/include/models.h
lib/logic.ts          rules, no React
lib/storage.ts        load, clean, save, import/export
lib/game.ts           points, levels, badges, goal colours (derived, nothing stored)
lib/sound.ts          Web Audio sound effects
lib/store.tsx         React context; every change saves
```
