// Include own header FIRST
#include "utils.h"

// Standard library includes
#include <algorithm>
#include <cctype>
#include <iostream>
#include <random>
#include <sstream>
#include <string>

// ID Generator
std::string generateUUID() {
  // One generator for the whole program, seeded once.
  // Re-seeding on every call (as before) is slower and gives worse randomness.
  static std::mt19937_64 gen{std::random_device{}()};
  std::uniform_int_distribution<> dis(0, 15); // one hex digit

  const char *hex = "0123456789abcdef";
  std::stringstream ss;

  for (int i = 0; i < 36; i++) {
    if (i == 8 || i == 13 || i == 18 || i == 23) {
      ss << '-';
    } else if (i == 14) {
      ss << '4'; // version 4
    } else if (i == 19) {
      ss << hex[(dis(gen) & 0x3) | 0x8]; // variant bits 10xx
    } else {
      ss << hex[dis(gen)];
    }
  }

  return ss.str();
}

std::string readLine(const std::string &prompt) {
  std::cout << prompt << std::flush;
  std::string line;
  if (!std::getline(std::cin, line)) {
    return "";
  }
  // Windows files and some terminals can leave a trailing '\r'.
  if (!line.empty() && line.back() == '\r') {
    line.pop_back();
  }
  return line;
}

bool inputClosed() { return !std::cin.good(); }

std::string trim(const std::string &text) {
  const char *spaces = " \t\r\n";
  size_t start = text.find_first_not_of(spaces);
  if (start == std::string::npos) {
    return "";
  }
  size_t end = text.find_last_not_of(spaces);
  return text.substr(start, end - start + 1);
}

std::string toLower(std::string text) {
  std::transform(text.begin(), text.end(), text.begin(),
                 [](unsigned char c) { return std::tolower(c); });
  return text;
}

bool parseNumber(const std::string &text, int &out) {
  std::string t = trim(text);
  if (t.empty() || t.size() > 6) {
    return false;
  }
  for (char c : t) {
    if (!std::isdigit(static_cast<unsigned char>(c))) {
      return false;
    }
  }
  out = std::stoi(t);
  return true;
}

void clearScreen() {
  // \033[2J clears the screen, \033[H moves the cursor to the top-left.
  std::cout << "\033[2J\033[H";
}
