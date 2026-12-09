#include "screens/view_goals.h"

#include <iostream>
#include <string>

#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

void renderViewGoals(AppState &state) {
  renderAppHeader();
  std::cout << "\nGoals\n\n";

  if (state.goals.empty()) {
    std::cout << "  No goals yet.\n";
  }

  int i = 1;
  for (const Goal &goal : state.goals) {
    Progress p = goalProgress(goal);
    std::cout << "  " << i++ << ". "
              << (goal.title.empty() ? "(untitled)" : goal.title) << "\n";
    if (!goal.description.empty()) {
      std::cout << "     " << goal.description << "\n";
    }
    std::cout << "     " << progressBar(p.done, p.total) << " tasks, "
              << goal.segments.size() << " segments\n\n";
  }

  std::cout << "[number] Open goal   [G] Add goal   [B] Back\n";
  renderSystemMessage(state);
}

void handleViewGoals(AppState &state) {
  renderViewGoals(state);
  std::string input = toLower(trim(readLine("Choose an option: ")));

  int number = 0;
  if (parseNumber(input, number)) {
    if (number >= 1 && number <= static_cast<int>(state.goals.size())) {
      state.selectedGoalId = state.goals[number - 1].id;
      state.currentScreen = Screen::GoalDetail;
    } else {
      state.systemMsg = "No goal number " + input + ".";
    }
  } else if (input == "g") {
    state.currentScreen = Screen::AddGoal;
  } else if (input == "b" || inputClosed()) {
    state.currentScreen = Screen::Dashboard;
  } else if (!input.empty()) {
    state.systemMsg = "Invalid input: " + input;
  }
}
