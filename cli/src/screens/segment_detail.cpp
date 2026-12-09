#include "screens/segment_detail.h"

#include <iostream>
#include <string>

#include "goal_logic.h"
#include "models.h"
#include "ui.h"
#include "utils.h"

void renderSegmentDetail(AppState &state, const Goal &goal,
                         const Segment &segment) {
  renderAppHeader();
  std::cout << "\n" << goal.title << " › " << segment.title << "\n";
  if (!segment.description.empty()) {
    std::cout << segment.description << "\n";
  }
  Progress p = segmentProgress(segment);
  std::cout << progressBar(p.done, p.total) << "  ("
            << statusLabel(segment.status) << ")\n";

  std::cout << "\nTasks\n";
  if (segment.tasks.empty()) {
    std::cout << "  None yet. Add small tasks you can finish in ~5 minutes.\n";
  }
  int i = 1;
  for (const Task &task : segment.tasks) {
    std::cout << "  " << i++ << ". [" << (task.done ? 'x' : ' ') << "] "
              << task.title;
    std::string blocker = task.done ? "" : blockingTaskTitle(segment, task);
    if (!blocker.empty()) {
      std::cout << "  (locked: do \"" << blocker << "\" first)";
    }
    std::cout << "\n";
    if (!task.description.empty()) {
      std::cout << "         " << task.description << "\n";
    }
  }

  std::cout << "\n[number] Toggle done   [A] Add task   [E] Edit task   [D] "
               "Delete task\n[L] Link tasks   [S] Edit segment   [X] Delete "
               "segment   [B] Back\n";
  renderSystemMessage(state);
}

// Ask for a task number and return its index, or -1.
static int askTaskIndex(AppState &state, const Segment &segment,
                        const std::string &prompt) {
  int number = 0;
  if (!parseNumber(readLine(prompt), number) || number < 1 ||
      number > static_cast<int>(segment.tasks.size())) {
    state.systemMsg = "No such task.";
    return -1;
  }
  return number - 1;
}

static void addTask(AppState &state, Segment &segment) {
  std::string title = trim(readLine("Task title (empty to cancel): "));
  if (title.empty()) {
    state.systemMsg = "Cancelled.";
    return;
  }
  Task task;
  task.id = generateUUID();
  task.title = title;
  task.description = trim(readLine("Task description (can be empty): "));
  segment.tasks.push_back(task);
  refreshSegmentStatus(segment); // a Done segment reopens
  if (persist(state)) {
    state.systemMsg = "✅ Task added.";
  }
}

// "Task A, then task B": B stays locked until A is done.
static void linkTasks(AppState &state, Segment &segment) {
  if (segment.tasks.size() < 2) {
    state.systemMsg = "Need at least 2 tasks to link.";
    return;
  }
  int first = askTaskIndex(state, segment, "Task to do first (number): ");
  if (first < 0) {
    return;
  }
  std::string input =
      trim(readLine("Task that comes after it (number, 0 to unlink): "));
  Task &from = segment.tasks[first];

  if (input == "0") {
    from.nextTaskId.clear();
    if (persist(state)) {
      state.systemMsg = "Link removed.";
    }
    return;
  }

  int number = 0;
  if (!parseNumber(input, number) || number < 1 ||
      number > static_cast<int>(segment.tasks.size()) ||
      number - 1 == first) {
    state.systemMsg = "No such task.";
    return;
  }
  Task &to = segment.tasks[number - 1];
  // Refuse loops (A -> B -> C -> A): every task in one would stay locked.
  // Each task has at most one "next", so we just walk the chain from `to`.
  std::string id = to.nextTaskId;
  for (size_t steps = 0; !id.empty() && steps <= segment.tasks.size();
       steps++) {
    if (id == from.id) {
      state.systemMsg = "That would make a loop. Unlink a task first.";
      return;
    }
    Task *next = findTask(segment, id);
    id = next ? next->nextTaskId : "";
  }
  from.nextTaskId = to.id;
  if (persist(state)) {
    state.systemMsg = "Linked: \"" + to.title + "\" unlocks after \"" +
                      from.title + "\".";
  }
}

void handleSegmentDetail(AppState &state) {
  Goal *goal = selectedGoal(state);
  Segment *segment = goal ? findSegment(*goal, state.selectedSegmentId)
                          : nullptr;
  if (!segment) {
    state.currentScreen = goal ? Screen::GoalDetail : Screen::ViewGoals;
    return;
  }

  renderSegmentDetail(state, *goal, *segment);
  std::string input = toLower(trim(readLine("Choose an option: ")));

  int number = 0;
  if (parseNumber(input, number)) {
    if (number >= 1 && number <= static_cast<int>(segment->tasks.size())) {
      Task &task = segment->tasks[number - 1];
      if (!task.done && isTaskLocked(*segment, task)) {
        state.systemMsg = "Locked. Do \"" +
                          blockingTaskTitle(*segment, task) + "\" first.";
      } else {
        setTaskDone(*segment, task, !task.done);
        if (persist(state)) {
          state.systemMsg = task.done ? "✅ Done! The snowball grows."
                                      : "Marked not done.";
        }
      }
    } else {
      state.systemMsg = "No task number " + input + ".";
    }
  } else if (input == "a") {
    addTask(state, *segment);
  } else if (input == "e") {
    int i = askTaskIndex(state, *segment, "Task to edit (number): ");
    if (i >= 0) {
      Task &task = segment->tasks[i];
      task.title = editField("Title", task.title);
      task.description = editField("Description", task.description);
      if (persist(state)) {
        state.systemMsg = "✅ Task updated.";
      }
    }
  } else if (input == "d") {
    int i = askTaskIndex(state, *segment, "Task to delete (number): ");
    if (i >= 0 &&
        confirm("Delete \"" + segment->tasks[i].title + "\"?")) {
      removeTask(*segment, segment->tasks[i].id);
      if (persist(state)) {
        state.systemMsg = "Task deleted.";
      }
    }
  } else if (input == "l") {
    linkTasks(state, *segment);
  } else if (input == "s") {
    segment->title = editField("Title", segment->title);
    segment->description = editField("Description", segment->description);
    if (persist(state)) {
      state.systemMsg = "✅ Segment updated.";
    }
  } else if (input == "x") {
    if (confirm("Delete segment \"" + segment->title +
                "\" and all its tasks?")) {
      std::string id = segment->id;
      for (size_t i = 0; i < goal->segments.size(); i++) {
        if (goal->segments[i].id == id) {
          goal->segments.erase(goal->segments.begin() + i);
          break;
        }
      }
      if (persist(state)) {
        state.systemMsg = "Segment deleted.";
      }
      state.selectedSegmentId.clear();
      state.currentScreen = Screen::GoalDetail;
    }
  } else if (input == "b" || inputClosed()) {
    state.currentScreen = Screen::GoalDetail;
  } else if (!input.empty()) {
    state.systemMsg = "Invalid input: " + input;
  }
}
