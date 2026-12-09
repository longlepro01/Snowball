cmake_minimum_required(VERSION 3.10)
project(Snowball CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED True)
set(CMAKE_CXX_EXTENSIONS OFF)

# nlohmann/json is vendored as a single header in include/nlohmann,
# so no find_package is needed: the include directory is enough.

add_executable(snowball
    src/main.cpp
    src/helpers/data_manager.cpp
    src/helpers/goal_logic.cpp
    src/helpers/utils.cpp
    src/screens/ui.cpp
    src/screens/dashboard.cpp
    src/screens/add_goal.cpp
    src/screens/view_goals.cpp
    src/screens/goal_detail.cpp
    src/screens/segment_detail.cpp
    src/screens/random_task.cpp
)

target_include_directories(snowball PRIVATE include)

# Absolute path to cli/data, so the save file is found from any folder.
target_compile_definitions(snowball PRIVATE
    SNOWBALL_DATA_DIR="${CMAKE_CURRENT_SOURCE_DIR}/data")

if(MSVC)
    # /utf-8: the source has emoji; /W4: helpful warnings.
    target_compile_options(snowball PRIVATE /utf-8 /W4)
else()
    target_compile_options(snowball PRIVATE -Wall -Wextra)
endif()

# Older GCC (8.x) needs an extra library for std::filesystem.
if(CMAKE_CXX_COMPILER_ID STREQUAL "GNU" AND CMAKE_CXX_COMPILER_VERSION VERSION_LESS 9.0)
    target_link_libraries(snowball PRIVATE stdc++fs)
endif()
