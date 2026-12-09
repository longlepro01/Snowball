#include "goal_logic.h"

#include <algorithm>
#include <chrono>
#include <ctime>
#include <set>
#include <string>
#include <vector>

#include "data_manager.h"

// ---------------------------------------------------------------- Lookups

Goal *findGoal(AppState &state, const std::string &goalId) {
  for (Goal &goal : state.goals) {
    if (goal.id == goalId) {
      return &goal;
    }
  }
  return nullptr;
}

Segment *findSegment(Goal &goal, const std::string &segmentId) {
  for (Segment &segment : goal.segments) {
    if (segment.id == segmentId) {
      return &segment;
    }
  }
  return nullptr;
}

Task *findTask(Segment &segment, const std::string &taskId) {
  for (Task &task : segment.tasks) {
    if (task.id == taskId) {
      return &task;
    }
  }
  return nullptr;
}

Goal *selectedGoal(AppState &state) {
  return findGoal(state, state.selectedGoalId);
}

Segment *selectedSegment(AppState &state) {
  Goal *goal = selectedGoal(state);
  return goal ? findSegment(*goal, state.selectedSegmentId) : nullptr;
}

// ------------------------------------------------------ Progress / status

Progress segmentProgress(const Segment &segment) {
  Progress p;
  p.total = static_cast<int>(segment.tasks.size());
  for (const Task &task : segment.tasks) {
    if (task.done) {
      p.done++;
    }
  }
  return p;
}

Progress goalProgress(const Goal &goal) {
  Progress p;
  for (const Segment &segment : goal.segments) {
    Progress s = segmentProgress(segment);
    p.done += s.done;
    p.total += s.total;
  }
  return p;
}

void refreshSegmentStatus(Segment &segment) {
  Progress p = segmentProgress(segment);
  if (p.total == 0 || p.done == 0) {
    segment.status = SegmentStatus::NotStarted;
  } else if (p.done == p.total) {
    segment.status = SegmentStatus::Done;
  } else {
    segment.status = SegmentStatus::InProgress;
  }
}

std::string statusLabel(SegmentStatus status) {
  switch (status) {
  case SegmentStatus::NotStarted:
    return "Not started";
  case SegmentStatus::InProgress:
    return "In progress";
  case SegmentStatus::Done:
    return "Done";
  }
  return "";
}

// ------------------------------------------------------------------ Tasks

void setTaskDone(Segment &segment, Task &task, bool done) {
  task.done = done;
  task.completedAt = done ? nowSeconds() : 0;
  refreshSegmentStatus(segment);
}

bool isTaskLocked(const Segment &segment, const Task &task) {
  return !blockingTaskTitle(segment, task).empty();
}

std::string blockingTaskTitle(const Segment &segment, const Task &task) {
  for (const Task &other : segment.tasks) {
    if (other.id != task.id && !other.done && other.nextTaskId == task.id) {
      return other.title.empty() ? "(untitled)" : other.title;
    }
  }
  return "";
}

void removeTask(Segment &segment, const std::string &taskId) {
  // Erase-remove idiom: move matching items to the end, then erase them.
  segment.tasks.erase(
      std::remove_if(segment.tasks.begin(), segment.tasks.end(),
                     [&](const Task &t) { return t.id == taskId; }),
      segment.tasks.end());
  for (Task &task : segment.tasks) {
    if (task.nextTaskId == taskId) {
      task.nextTaskId.clear();
    }
  }
  refreshSegmentStatus(segment);
}

// ------------------------------------------------------------------- Roll

std::vector<TaskRef> rollPool(AppState &state, const std::string &goalId) {
  std::vector<TaskRef> pool;
  for (Goal &goal : state.goals) {
    if (!goalId.empty() && goal.id != goalId) {
      continue;
    }
    for (Segment &segment : goal.segments) {
      if (segment.status == SegmentStatus::Done) {
        continue;
      }
      for (Task &task : segment.tasks) {
        if (!task.done && !isTaskLocked(segment, task)) {
          pool.push_back({goal.id, segment.id, task.id});
        }
      }
    }
  }
  return pool;
}

// --------------------------------------------------------------- Momentum

std::int64_t nowSeconds() {
  using namespace std::chrono;
  return duration_cast<seconds>(system_clock::now().time_since_epoch())
      .count();
}

// Turn a timestamp into a "local day number" so we can compare days.
// mktime() on local midnight gives the same value for any time on that day;
// dividing by 86400 and rounding absorbs daylight-saving shifts.
static long localDayNumber(std::int64_t seconds) {
  std::time_t t = static_cast<std::time_t>(seconds);
  std::tm local = *std::localtime(&t);
  local.tm_hour = 0;
  local.tm_min = 0;
  local.tm_sec = 0;
  local.tm_isdst = -1; // let the C library work out DST
  std::time_t midnight = std::mktime(&local);
  return static_cast<long>((static_cast<double>(midnight) / 86400.0) + 0.5);
}

Momentum computeMomentum(AppState &state) {
  Momentum m;
  long today = localDayNumber(nowSeconds());

  std::set<long> activeDays;
  struct Done {
    std::int64_t at;
    TaskRef ref;
  };
  std::vector<Done> finished;

  for (Goal &goal : state.goals) {
    for (Segment &segment : goal.segments) {
      for (Task &task : segment.tasks) {
        if (!task.done || task.completedAt == 0) {
          continue; // done tasks from old files have no date
        }
        long day = localDayNumber(task.completedAt);
        activeDays.insert(day);
        if (day == today) {
          m.doneToday++;
        }
        if (day > today - 7) {
          m.doneThisWeek++;
        }
        finished.push_back({task.completedAt, {goal.id, segment.id, task.id}});
      }
    }
  }

  // Streak: count back from today. If nothing yet today, a streak that
  // ended yesterday is still alive.
  long day = activeDays.count(today) ? today : today - 1;
  while (activeDays.count(day)) {
    m.streakDays++;
    day--;
  }

  std::sort(finished.begin(), finished.end(),
            [](const Done &a, const Done &b) { return a.at > b.at; });
  for (size_t i = 0; i < finished.size() && i < 3; i++) {
    m.recent.push_back(finished[i].ref);
  }
  return m;
}

// ----------------------------------------------------------------- Saving

bool persist(AppState &state) {
  std::string error;
  if (!saveData(state.goals, state.dataFile, error)) {
    state.systemMsg = "Not saved! " + error;
    return false;
  }
  return true;
}
