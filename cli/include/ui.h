#ifndef UI_H
#define UI_H

#include <string>

#include "models.h"

// Clear the screen and print the app title bar.
void renderAppHeader();

// Print the system message (if any) and clear it, so it shows only once.
void renderSystemMessage(AppState &state);

// Text progress bar, e.g. "[####------] 4/10".
std::string progressBar(int done, int total, int width = 10);

// Ask a yes/no question. Only "y" or "yes" counts as yes.
bool confirm(const std::string &question);

// Show an edit prompt with the current value. Enter keeps the old value.
std::string editField(const std::string &label, const std::string &current);

#endif
