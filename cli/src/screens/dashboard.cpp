#include "screens/dashboard.h"

// Standard Library
#include <iostream>
#include <string>

// Project headers
#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

void renderDashboard(AppState &state) {
  renderAppHeader();

  if (state.goals.empty()) {
    std::cout << "\nNo goals yet. Press G to add your first one.\n";
  } else {
    std::cout << "\nYour goals\n";
    for (const Goal &goal : state.goals) {
      Progress p = goalProgress(goal);
      std::cout << "  " << progressBar(p.done, p.total) << "  "
                << (goal.title.empty() ? "(untitled)" : goal.title) << "\n";
    }

    Momentum m = computeMomentum(state);
    std::cout << "\nMomentum\n";
    std::cout << "  Today: " << m.doneToday
              << "   Last 7 days: " << m.doneThisWeek
              << "   Streak: " << m.streakDays
              << (m.streakDays == 1 ? " day" : " days") << "\n";

    if (!m.recent.empty()) {
      std::cout << "\nRecently done\n";
      for (const TaskRef &ref : m.recent) {
        Goal *goal = findGoal(state, ref.goalId);
        Segment *segment = goal ? findSegment(*goal, ref.segmentId) : nullptr;
        Task *task = segment ? findTask(*segment, ref.taskId) : nullptr;
        if (task) {
          std::cout << "  [x] " << task->title << "  (" << goal->title
                    << ")\n";
        }
      }
    }
  }

  std::cout << "\n[G] Add goal   [V] View goals   [T] Roll a task   [Q] Quit\n";
  renderSystemMessage(state);
}

void handleDashboardInput(AppState &state) {
  renderDashboard(state);
  std::string key = toLower(trim(readLine("Choose an option: ")));

  if (key == "g") {
    state.currentScreen = Screen::AddGoal;
  } else if (key == "v") {
    state.currentScreen = Screen::ViewGoals;
  } else if (key == "t") {
    state.rollGoalId.clear(); // roll across all goals
    state.rollReturnScreen = Screen::Dashboard;
    state.currentScreen = Screen::RandomTask;
  } else if (key == "q" || inputClosed()) {
    // Every change is already saved, so quitting is just stopping the loop.
    std::cout << "Goodbye!\n";
    state.running = false;
  } else if (!key.empty()) {
    state.systemMsg = "Invalid input: " + key;
  }
}
