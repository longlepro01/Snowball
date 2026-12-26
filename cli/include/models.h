// models.h
// Plain data structures for Snowball. No logic lives here, only shapes.
#ifndef MODELS_H
#define MODELS_H

#include <cstdint>
#include <string>
#include <vector>

// Every screen the app can show. main.cpp switches on this value.
enum class Screen {
  Dashboard,
  AddGoal,
  ViewGoals,
  GoalDetail,
  SegmentDetail,
  RandomTask
};

// Stored in JSON as 0, 1, 2 so older save files keep working.
enum class SegmentStatus { NotStarted = 0, InProgress = 1, Done = 2 };

struct Task {
  std::string id;
  std::string title;
  std::string description;
  bool done = false;

  // Optional chain: when this task is done, the task with this id unlocks.
  // We store an id instead of a pointer: pointers into a std::vector break
  // as soon as the vector grows, and they cannot be written to JSON.
  std::string nextTaskId;

  // Seconds since the Unix epoch when the task was finished, 0 if not done.
  // Used for the dashboard stats (today, this week, streak).
  std::int64_t completedAt = 0;
};

struct Segment {
  std::string id;
  std::string title;
  std::string description;
  std::vector<Task> tasks;
  SegmentStatus status = SegmentStatus::NotStarted;
  // Optional target date "YYYY-MM-DD", set in the web app ("" = none).
  // The web app calls segments "milestones"; the CLI keeps it so a save
  // round-trips without losing it.
  std::string dueDate;
};

struct Goal {
  std::string id;
  std::string title;
  std::string description;
  std::vector<Segment> segments;
  int orderIndex = 0;
};

// Everything the running app needs to remember between screens.
struct AppState {
  Screen currentScreen = Screen::Dashboard;
  std::vector<Goal> goals;
  std::string systemMsg;
  bool running = true;

  // Where goals are loaded from and saved to.
  std::string dataFile;

  // Navigation context: which goal / segment is open.
  // Ids, not indexes, so deleting an item never points us at the wrong one.
  std::string selectedGoalId;
  std::string selectedSegmentId;

  // Roll context: "" means roll across all goals.
  std::string rollGoalId;
  Screen rollReturnScreen = Screen::Dashboard;
};

#endif // MODELS_H
