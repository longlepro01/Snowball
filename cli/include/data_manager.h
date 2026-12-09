#ifndef DATA_MANAGER_H
#define DATA_MANAGER_H

#include <string>
#include <vector>

#include "models.h"

// Load goals from a JSON file.
// - Missing file: returns true with an empty list (first run).
// - Broken file: returns false and fills `error`; the file is left untouched.
bool loadDataFromFile(const std::string &filename, std::vector<Goal> &goals,
                      std::string &error);

// Save goals to a JSON file. Writes to "<file>.tmp" first, then renames it,
// so a crash mid-write can never leave a half-written save file.
bool saveData(const std::vector<Goal> &goals, const std::string &filename,
              std::string &error);

#endif // DATA_MANAGER_H
