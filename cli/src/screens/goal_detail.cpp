#include "screens/goal_detail.h"

#include <iostream>
#include <string>

#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

void renderGoalDetail(AppState &state, const Goal &goal) {
  renderAppHeader();
  Progress total = goalProgress(goal);

  std::cout << "\nGoal: " << (goal.title.empty() ? "(untitled)" : goal.title)
            << "\n";
  if (!goal.description.empty()) {
    std::cout << goal.description << "\n";
  }
  std::cout << progressBar(total.done, total.total) << " tasks done\n";

  std::cout << "\nSegments\n";
  if (goal.segments.empty()) {
    std::cout << "  None yet. Break this goal into a few milestones with A.\n";
  }
  int i = 1;
  for (const Segment &segment : goal.segments) {
    Progress p = segmentProgress(segment);
    std::cout << "  " << i++ << ". " << segment.title << "  "
              << progressBar(p.done, p.total, 5) << "  ("
              << statusLabel(segment.status) << ")";
    if (!segment.dueDate.empty()) {
      std::cout << "  due " << segment.dueDate;
    }
    std::cout << "\n";
  }

  std::cout << "\n[number] Open segment   [A] Add segment   [R] Roll in this "
               "goal\n[E] Edit goal   [D] Delete goal   [B] Back\n";
  renderSystemMessage(state);
}

static void addSegment(AppState &state, Goal &goal) {
  std::string title = trim(readLine("Segment title (empty to cancel): "));
  if (title.empty()) {
    state.systemMsg = "Cancelled.";
    return;
  }
  Segment segment;
  segment.id = generateUUID();
  segment.title = title;
  segment.description = trim(readLine("Segment description (can be empty): "));
  goal.segments.push_back(segment);
  if (persist(state)) {
    state.systemMsg = "✅ Segment added.";
  }
}

void handleGoalDetail(AppState &state) {
  Goal *goal = selectedGoal(state);
  if (!goal) {
    state.currentScreen = Screen::ViewGoals;
    return;
  }

  renderGoalDetail(state, *goal);
  std::string input = toLower(trim(readLine("Choose an option: ")));

  int number = 0;
  if (parseNumber(input, number)) {
    if (number >= 1 && number <= static_cast<int>(goal->segments.size())) {
      state.selectedSegmentId = goal->segments[number - 1].id;
      state.currentScreen = Screen::SegmentDetail;
    } else {
      state.systemMsg = "No segment number " + input + ".";
    }
  } else if (input == "a") {
    addSegment(state, *goal);
  } else if (input == "r") {
    state.rollGoalId = goal->id;
    state.rollReturnScreen = Screen::GoalDetail;
    state.currentScreen = Screen::RandomTask;
  } else if (input == "e") {
    goal->title = editField("Title", goal->title);
    goal->description = editField("Description", goal->description);
    if (persist(state)) {
      state.systemMsg = "✅ Goal updated.";
    }
  } else if (input == "d") {
    if (confirm("Delete \"" + goal->title + "\" and all its tasks?")) {
      std::string id = goal->id;
      for (size_t i = 0; i < state.goals.size(); i++) {
        if (state.goals[i].id == id) {
          state.goals.erase(state.goals.begin() + i);
          break;
        }
      }
      // `goal` now points at freed memory: do not use it after this line.
      if (persist(state)) {
        state.systemMsg = "Goal deleted.";
      }
      state.selectedGoalId.clear();
      state.currentScreen = Screen::ViewGoals;
    } else {
      state.systemMsg = "Kept.";
    }
  } else if (input == "b" || inputClosed()) {
    state.currentScreen = Screen::ViewGoals;
  } else if (!input.empty()) {
    state.systemMsg = "Invalid input: " + input;
  }
}
