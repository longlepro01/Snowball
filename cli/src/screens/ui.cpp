#include "ui.h"

#include <iostream>
#include <string>

#include "utils.h"

void renderAppHeader() {
  clearScreen();
  std::cout << "\n❄️  Snowball – Task-centric Goal Tracker\n";
  std::cout << "--------------------------------------\n";
}

void renderSystemMessage(AppState &state) {
  std::cout << "\n";
  if (!state.systemMsg.empty()) {
    std::cout << ">> " << state.systemMsg << "\n";
    state.systemMsg.clear();
  }
}

std::string progressBar(int done, int total, int width) {
  int filled = total > 0 ? (done * width) / total : 0;
  return "[" + std::string(filled, '#') + std::string(width - filled, '-') +
         "] " + std::to_string(done) + "/" + std::to_string(total);
}

bool confirm(const std::string &question) {
  std::string answer = toLower(trim(readLine(question + " [y/N]: ")));
  return answer == "y" || answer == "yes";
}

std::string editField(const std::string &label, const std::string &current) {
  std::cout << label << " (now: " << (current.empty() ? "-" : current)
            << ")\n";
  std::string value = readLine("New value, Enter to keep: ");
  return value.empty() ? current : value;
}
