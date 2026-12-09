#ifndef SEGMENT_DETAIL_H
#define SEGMENT_DETAIL_H

#include "models.h"

// One segment: its tasks, plus add / edit / delete / link / toggle actions.
void renderSegmentDetail(AppState &state, const Goal &goal,
                         const Segment &segment);
void handleSegmentDetail(AppState &state);

#endif
