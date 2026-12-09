#include "screens/random_task.h"

#include <iostream>
#include <random>
#include <string>
#include <vector>

#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

// Pick a random task from the pool, avoiding `previousTaskId` when there is
// any other choice (so Reroll always shows something new).
static TaskRef pickTask(const std::vector<TaskRef> &pool,
                        const std::string &previousTaskId) {
  static std::mt19937 gen{std::random_device{}()};

  std::vector<TaskRef> choices;
  for (const TaskRef &ref : pool) {
    if (ref.taskId != previousTaskId) {
      choices.push_back(ref);
    }
  }
  if (choices.empty()) {
    choices = pool;
  }
  std::uniform_int_distribution<size_t> dis(0, choices.size() - 1);
  return choices[dis(gen)];
}

static void leaveRoll(AppState &state) {
  state.currentScreen = state.rollReturnScreen;
}

// The roll screen keeps its own small loop: Reroll stays here, Done and
// Back leave. That keeps "the current pick" a local variable instead of
// one more field in AppState.
void handleRandomTask(AppState &state) {
  std::string previousTaskId;
  TaskRef pick;
  bool havePick = false;

  while (state.running) {
    std::vector<TaskRef> pool = rollPool(state, state.rollGoalId);

    renderAppHeader();
    std::cout << "\n🎲 Roll"
              << (state.rollGoalId.empty() ? " (all goals)" : " (this goal)")
              << "\n\n";

    if (pool.empty()) {
      std::cout << "Nothing to roll. Add some tasks to your segments.\n";
      renderSystemMessage(state);
      readLine("Press Enter to go back.");
      leaveRoll(state);
      return;
    }

    if (!havePick) {
      pick = pickTask(pool, previousTaskId);
      previousTaskId = pick.taskId;
      havePick = true;
    }

    Goal *goal = findGoal(state, pick.goalId);
    Segment *segment = findSegment(*goal, pick.segmentId);
    Task *task = findTask(*segment, pick.taskId);

    std::cout << goal->title << " › " << segment->title << "\n\n";
    std::cout << "  ▶ " << task->title << "\n";
    if (!task->description.empty()) {
      std::cout << "    " << task->description << "\n";
    }
    std::cout << "\n" << pool.size() << " doable task"
              << (pool.size() == 1 ? "" : "s") << " in the pool.\n";
    std::cout << "\n[D] Done   [R] Reroll   [B] Back\n";
    renderSystemMessage(state);

    std::string input = toLower(trim(readLine("Choose an option: ")));

    if (input == "d") {
      setTaskDone(*segment, *task, true);
      if (persist(state)) {
        state.systemMsg = "✅ \"" + task->title + "\" done. Keep rolling!";
      }
      leaveRoll(state);
      return;
    } else if (input == "b" || inputClosed()) {
      leaveRoll(state);
      return;
    } else if (input == "r") {
      havePick = false; // next loop picks a different task
    } else if (!input.empty()) {
      state.systemMsg = "Invalid input: " + input; // same task stays up
    }
  }
}
