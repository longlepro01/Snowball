// Include own header FIRST
#include "data_manager.h"

// Standard library includes
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>

// Third-party libraries
#include <nlohmann/json.hpp>

#include "utils.h"

using json = nlohmann::json;
namespace fs = std::filesystem;

// Bump this when the file layout changes, so old files can be migrated.
static const int kSaveVersion = 1;

// ---------------------------------------------------------------------------
// JSON <-> struct conversion
//
// nlohmann/json finds these functions automatically (by name and namespace)
// when you write `json j = task;` or `Task t = j.get<Task>();`.
// Reading uses getString()/j.value() with defaults, so missing fields or
// `null` values (as in the backend mock data) never crash the app.
// ---------------------------------------------------------------------------

static std::string getString(const json &j, const char *key) {
  auto it = j.find(key);
  if (it == j.end() || !it->is_string()) {
    return "";
  }
  return it->get<std::string>();
}

// j.value() throws if a field holds the wrong type (e.g. "done": null),
// which would reject the whole file. These helpers fall back instead.
static bool getBool(const json &j, const char *key, bool fallback) {
  auto it = j.find(key);
  return (it != j.end() && it->is_boolean()) ? it->get<bool>() : fallback;
}

static std::int64_t getInt(const json &j, const char *key,
                           std::int64_t fallback) {
  auto it = j.find(key);
  return (it != j.end() && it->is_number()) ? it->get<std::int64_t>()
                                            : fallback;
}

// Older files have no ids. Give every item one so links and navigation work.
static std::string idOrNew(const json &j) {
  std::string id = getString(j, "id");
  return id.empty() ? generateUUID() : id;
}

void to_json(json &j, const Task &t) {
  j = json{{"id", t.id},
           {"title", t.title},
           {"description", t.description},
           {"done", t.done},
           {"nextTaskId", t.nextTaskId},
           {"completedAt", t.completedAt}};
}

void from_json(const json &j, Task &t) {
  t.id = idOrNew(j);
  t.title = getString(j, "title");
  t.description = getString(j, "description");
  t.done = getBool(j, "done", false);
  t.nextTaskId = getString(j, "nextTaskId");
  t.completedAt = getInt(j, "completedAt", 0);
}

void to_json(json &j, const Segment &s) {
  j = json{{"id", s.id},
           {"title", s.title},
           {"description", s.description},
           {"status", static_cast<int>(s.status)},
           {"dueDate", s.dueDate},
           {"tasks", s.tasks}};
}

void from_json(const json &j, Segment &s) {
  s.id = idOrNew(j);
  s.title = getString(j, "title");
  s.description = getString(j, "description");
  s.dueDate = getString(j, "dueDate");
  int status = static_cast<int>(getInt(j, "status", 0));
  if (status < 0 || status > 2) {
    status = 0;
  }
  s.status = static_cast<SegmentStatus>(status);
  if (j.contains("tasks") && j["tasks"].is_array()) {
    s.tasks = j["tasks"].get<std::vector<Task>>();
  }
}

void to_json(json &j, const Goal &g) {
  j = json{{"id", g.id},
           {"title", g.title},
           {"description", g.description},
           {"orderIndex", g.orderIndex},
           {"segments", g.segments}};
}

void from_json(const json &j, Goal &g) {
  g.id = idOrNew(j);
  g.title = getString(j, "title");
  g.description = getString(j, "description");
  g.orderIndex = static_cast<int>(getInt(j, "orderIndex", 0));
  if (j.contains("segments") && j["segments"].is_array()) {
    g.segments = j["segments"].get<std::vector<Segment>>();
  }
}

// ---------------------------------------------------------------------------

bool loadDataFromFile(const std::string &filename, std::vector<Goal> &goals,
                      std::string &error) {
  goals.clear();

  std::ifstream file(filename);
  if (!file.is_open()) {
    return true; // No save yet: start with an empty list.
  }

  try {
    json j;
    file >> j;
    if (j.contains("goals") && j["goals"].is_array()) {
      goals = j["goals"].get<std::vector<Goal>>();
    }
  } catch (const json::exception &e) {
    error = std::string("Could not read save file: ") + e.what();
    return false;
  }
  return true;
}

bool saveData(const std::vector<Goal> &goals, const std::string &filename,
              std::string &error) {
  json j;
  j["version"] = kSaveVersion;
  j["goals"] = json::array();

  int order = 0;
  for (Goal goal : goals) { // copy, so we can set orderIndex
    goal.orderIndex = ++order;
    j["goals"].push_back(goal);
  }

  try {
    fs::path target(filename);
    if (target.has_parent_path()) {
      fs::create_directories(target.parent_path());
    }

    fs::path temp = target;
    temp += ".tmp";
    {
      std::ofstream out(temp);
      if (!out.is_open()) {
        error = "Could not open " + temp.string() + " for writing.";
        return false;
      }
      out << j.dump(2); // pretty-printed, easy to read and diff
      if (!out) {
        error = "Write failed for " + temp.string() + ".";
        return false;
      }
    } // file is closed here, before the rename

    fs::rename(temp, target); // replaces the old save in one step
  } catch (const fs::filesystem_error &e) {
    error = std::string("Save failed: ") + e.what();
    return false;
  }
  return true;
}
