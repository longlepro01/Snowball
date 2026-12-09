#include "screens/add_goal.h"

#include <iostream>
#include <string>

#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

void renderAddGoal(const std::string &title, const std::string &description) {
  renderAppHeader();
  std::cout << "\nNew goal (type B as the title to cancel)\n\n";
  if (!title.empty()) {
    std::cout << "Goal title: " << title << "\n";
  }
  if (!description.empty()) {
    std::cout << "Goal description: " << description << "\n";
  }
  std::cout << "\n";
}

void handleAddGoal(AppState &state) {
  std::string title, description;

  renderAddGoal(title, description);
  title = trim(readLine("Enter goal title: "));

  while (title.empty() && !inputClosed()) {
    renderAddGoal(title, description);
    title = trim(readLine("Enter goal title (cannot be empty): "));
  }

  if (inputClosed() || toLower(title) == "b") {
    state.systemMsg = "Cancelled.";
    state.currentScreen = Screen::Dashboard;
    return;
  }

  renderAddGoal(title, description);
  description = trim(readLine("Enter goal description (can be empty): "));

  Goal goal;
  goal.id = generateUUID();
  goal.title = title;
  goal.description = description;
  state.goals.push_back(goal);

  if (persist(state)) {
    state.systemMsg = "✅ Goal added! Open it to add segments and tasks.";
  }

  // Jump straight into the new goal: the next thing to do is break it down.
  state.selectedGoalId = goal.id;
  state.currentScreen = Screen::GoalDetail;
}
