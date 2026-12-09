#ifndef UTILS_H
#define UTILS_H

#include <string>

// Generate a random version-4 style UUID string using only <random>.
std::string generateUUID();

// --- Input ---------------------------------------------------------------
// All input is line based (type, then press Enter). This uses only
// std::getline, so it behaves the same on macOS, Linux and Windows.
// Single-key input would need termios (Unix) or conio.h (Windows).

// Print the prompt and read one line. Returns "" if input is closed.
std::string readLine(const std::string &prompt);

// True once stdin has been closed (Ctrl+D / Ctrl+Z, or piped input ended).
bool inputClosed();

// Remove spaces at both ends.
std::string trim(const std::string &text);

// Lowercase a copy of the text (ASCII only, enough for menu letters).
std::string toLower(std::string text);

// Parse a 1-based list number like "3". Returns false if not a number.
bool parseNumber(const std::string &text, int &out);

// --- Output --------------------------------------------------------------
// Clear the terminal with ANSI escape codes. Supported by macOS and Linux
// terminals and by Windows Terminal / modern Windows 10+ consoles.
void clearScreen();

#endif // UTILS_H
