#ifndef GOAL_DETAIL_H
#define GOAL_DETAIL_H

#include "models.h"

// One goal: its segments, plus add / edit / delete / roll actions.
void renderGoalDetail(AppState &state, const Goal &goal);
void handleGoalDetail(AppState &state);

#endif
