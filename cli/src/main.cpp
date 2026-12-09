#include <iostream>
#include <string>

#include "data_manager.h"
#include "goal_logic.h"
#include "models.h"
#include "screens/add_goal.h"
#include "screens/dashboard.h"
#include "screens/goal_detail.h"
#include "screens/random_task.h"
#include "screens/segment_detail.h"
#include "screens/view_goals.h"
#include "utils.h"

// CMake sets SNOWBALL_DATA_DIR to the absolute path of cli/data, so the app
// finds its save file no matter which folder you run it from.
#ifndef SNOWBALL_DATA_DIR
#define SNOWBALL_DATA_DIR "data"
#endif

static void printUsage() {
  std::cout << "Usage: snowball [--data <path to save file>]\n"
            << "Default save file: " << SNOWBALL_DATA_DIR
            << "/localSave.json\n";
}

int main(int argc, char *argv[]) {
  AppState state;
  state.dataFile = std::string(SNOWBALL_DATA_DIR) + "/localSave.json";

  // Tiny argument parser: --data <file> and --help.
  for (int i = 1; i < argc; i++) {
    std::string arg = argv[i];
    if (arg == "--data" && i + 1 < argc) {
      state.dataFile = argv[++i];
    } else if (arg == "--help" || arg == "-h") {
      printUsage();
      return 0;
    } else {
      std::cerr << "Unknown argument: " << arg << "\n";
      printUsage();
      return 1;
    }
  }

  std::string error;
  if (!loadDataFromFile(state.dataFile, state.goals, error)) {
    // Refuse to start: saving now would overwrite the user's broken file.
    std::cerr << error << "\nFix or move " << state.dataFile
              << ", then start again.\n";
    return 1;
  }

  // Older save files may hold a status that no longer matches their tasks.
  for (Goal &goal : state.goals) {
    for (Segment &segment : goal.segments) {
      refreshSegmentStatus(segment);
    }
  }

  while (state.running) {
    switch (state.currentScreen) {
    case Screen::Dashboard:
      handleDashboardInput(state);
      break;
    case Screen::AddGoal:
      handleAddGoal(state);
      break;
    case Screen::ViewGoals:
      handleViewGoals(state);
      break;
    case Screen::GoalDetail:
      handleGoalDetail(state);
      break;
    case Screen::SegmentDetail:
      handleSegmentDetail(state);
      break;
    case Screen::RandomTask:
      handleRandomTask(state);
      break;
    }

    // Input closed (Ctrl+D, or the end of piped input): exit cleanly.
    // Nothing to save: every change was saved when it happened.
    if (inputClosed()) {
      state.running = false;
    }
  }

  return 0;
}
