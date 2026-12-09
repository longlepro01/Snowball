#ifndef RANDOM_TASK_H
#define RANDOM_TASK_H

#include "models.h"

// Roll picks one doable task at random. Uses state.rollGoalId as the scope
// and returns to state.rollReturnScreen when you go back.
void handleRandomTask(AppState &state);

#endif
