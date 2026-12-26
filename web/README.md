# Snowball web

Browser version of Snowball, built with Next.js (App Router), TypeScript and Tailwind CSS.

## Run

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in web/out/, host it anywhere
```

## How it works

- **Data** stays in the browser (`localStorage`, key `snowball.v1`). There is no server.
- **Import / Export** in the sidebar reads and writes the same JSON as `cli/data/localSave.json`,
  so you can move goals between the CLI and the web app.
- **Rules** (`lib/logic.ts`) are a port of `cli/src/helpers/goal_logic.cpp`: segment status follows
  its tasks, linked tasks stay locked until the task before them is done, Roll picks from tasks that
  are not done and not locked, and momentum counts today, the last 7 days and the day streak.

## Files

```
app/layout.tsx        shell: provider, sidebar, Roll dialog, toast
app/page.tsx          dashboard
app/goal/page.tsx     one goal (/goal?id=...)
components/           UI (AppShell, GoalView, SegmentCard, RollDialog, dialogs, ui/)
lib/types.ts          data shapes, same as cli/include/models.h
lib/logic.ts          rules, no React
lib/storage.ts        load, clean, save, import/export
lib/store.tsx         React context; every change saves
```
