// goal_logic.h
// The rules of Snowball, kept apart from the screens.
// Nothing here prints or reads input, so these functions are easy to reuse
// (for example by a future web front end).
#ifndef GOAL_LOGIC_H
#define GOAL_LOGIC_H

#include <cstdint>
#include <string>
#include <vector>

#include "models.h"

struct Progress {
  int done = 0;
  int total = 0;
};

// A task found by Roll, addressed by ids so it survives edits.
struct TaskRef {
  std::string goalId;
  std::string segmentId;
  std::string taskId;
};

// Momentum stats shown on the dashboard.
struct Momentum {
  int doneToday = 0;
  int doneThisWeek = 0; // last 7 days, today included
  int streakDays = 0;   // consecutive days with at least one task done
  std::vector<TaskRef> recent; // newest first, at most 3
};

// --- Lookups (return nullptr when not found) ---
Goal *findGoal(AppState &state, const std::string &goalId);
Segment *findSegment(Goal &goal, const std::string &segmentId);
Task *findTask(Segment &segment, const std::string &taskId);
Goal *selectedGoal(AppState &state);
Segment *selectedSegment(AppState &state);

// --- Progress and status ---
Progress segmentProgress(const Segment &segment);
Progress goalProgress(const Goal &goal);
// Status follows the tasks: none done = NotStarted, all done = Done.
void refreshSegmentStatus(Segment &segment);
std::string statusLabel(SegmentStatus status);

// --- Tasks ---
// Mark done or not done, and keep completedAt in step.
void setTaskDone(Segment &segment, Task &task, bool done);
// A task is locked while another unfinished task in its segment points to it
// with nextTaskId ("do that one first").
bool isTaskLocked(const Segment &segment, const Task &task);
// Title of the task that must be done first, "" if none.
std::string blockingTaskTitle(const Segment &segment, const Task &task);
// Delete a task and clear any link that pointed to it.
void removeTask(Segment &segment, const std::string &taskId);

// --- Roll ---
// Every task that is not done, not locked and not in a Done segment.
// goalId "" = all goals.
std::vector<TaskRef> rollPool(AppState &state, const std::string &goalId);

// --- Momentum ---
std::int64_t nowSeconds();
Momentum computeMomentum(AppState &state);

// --- Saving ---
// Save to state.dataFile. On failure, puts the reason in state.systemMsg.
bool persist(AppState &state);

#endif // GOAL_LOGIC_H
