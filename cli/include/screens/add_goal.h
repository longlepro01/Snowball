#ifndef ADD_GOAL_H
#define ADD_GOAL_H

#include <string>

#include "models.h"

void renderAddGoal(const std::string &title, const std::string &description);
void handleAddGoal(AppState &state);

#endif
