# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Snowball is a task-centric goal tracking application that helps users turn small actions into unstoppable progress. The project consists of:

- **CLI Application**: Interactive C++ interface (primary frontend)
- **Backend Services**: TypeScript handlers for data management
- **Data Storage**: JSON-based local storage with plans for SQLite/PostgreSQL

## Project Principles

**CRITICAL CONSTRAINTS:**
- ⚠️ **This is a LEARNING PROJECT** - Prefer educational approaches and explain design decisions
- ⚠️ **MUST be cross-platform** - Code must work on macOS, Linux (including WSL), and Windows without modification
- ⚠️ **NO OS-specific dependencies** - Only use C++ standard library or header-only libraries
- ⚠️ **NO platform-specific headers** - Avoid `<uuid/uuid.h>` (Linux), `<Rpc.h>` (Windows), or any OS-specific APIs
- ⚠️ **Portable C++17** - Stick to C++17 standard library features available on all platforms

## Build and Development Commands

### C++ CLI Application
```bash
# Configure build (run from cli directory)
cd cli
cmake -B build .

# Build the application
cmake --build build

# Run the application
./build/snowball
```

### Dependencies
- CMake 3.10+
- nlohmann/json 3.10.5+ (JSON parsing library)
- C++17 standard

Note: CMake configuration may vary by system. The CMakeLists.txt should be adjusted for local development environments.

## Architecture

```
cli/
  include/            headers (models.h, goal_logic.h, data_manager.h, ui.h, utils.h, screens/*.h)
  include/nlohmann/   vendored json.hpp (do not read it: ~230k tokens; use the nlohmann API from memory)
  src/main.cpp        argument parsing, load, main screen loop
  src/helpers/        data_manager (JSON load/save), goal_logic (rules), utils (input, UUID)
  src/screens/        one file per screen + ui.cpp (shared rendering helpers)
  data/localSave.json default save file (path baked in by CMake as SNOWBALL_DATA_DIR)
```

### Core Data Structures (`cli/include/models.h`)
- **Goal**: id, title, description, segments, orderIndex
- **Segment** ("milestone" in the web UI): id, title, description, tasks, status (`SegmentStatus`, derived from its tasks), dueDate ("YYYY-MM-DD" or "", set in the web app)
- **Task**: id, title, description, done, completedAt (epoch seconds), nextTaskId (optional chain: the linked task stays locked until this one is done)

All items are addressed by id, never by pointer or index. Old save files without ids get them on load.

### Screens
`Screen` enum in `models.h`; `main.cpp` calls one `handleX(state)` per loop. Each screen renders, reads one line, updates `AppState`.
- Dashboard: goal progress bars, momentum (today, last 7 days, streak), recently done
- AddGoal, ViewGoals, GoalDetail (segments CRUD), SegmentDetail (tasks CRUD, toggle done, link tasks)
- RandomTask (Roll): random task from the pool of not done, not locked tasks in segments that are not Done; scope is all goals or one goal

### Rules and persistence
- `goal_logic.cpp` holds all rules and does no I/O.
- Every change calls `persist(state)`, which saves via temp file + rename. There is no save-on-quit.
- Input is line based (`readLine`) for portability; no termios/conio.

### Web app (`web/`)
Next.js 15 App Router + TypeScript + Tailwind 4, static export (`output: "export"`). Data in localStorage; same JSON shape as the CLI.
`lib/logic.ts` mirrors `goal_logic.cpp`: change a rule in one, change it in the other. Drag and drop uses dnd-kit (`components/dnd.tsx`); a task moved to another milestone loses its links, since links work inside one milestone. Game layer (`lib/game.ts`): points, levels and badges are derived from the save file, never stored; prefs (daily goal, sound) live in localStorage `snowball.prefs`. `store.tsx` compares before/after each change to queue celebrations. Build check: `cd web && npm run lint && npm run build`.

### Not in v1
Backend (`backend/` is mock data only), SQLite/PostgreSQL, sync between devices, tests.
