cmake_minimum_required(VERSION 3.21)

# Keep the C++ standard aligned with the current Geode SDK template.
set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_VISIBILITY_PRESET hidden)

if ("${CMAKE_SYSTEM_NAME}" STREQUAL "iOS" OR IOS)
    set(CMAKE_OSX_ARCHITECTURES "arm64")
else()
    set(CMAKE_OSX_ARCHITECTURES "arm64;x86_64")
endif()

project(CreatorsTriggerEngine VERSION 0.1.3 LANGUAGES CXX)

# Compile the native mod source.
file(GLOB_RECURSE SOURCES CONFIGURE_DEPENDS
    "${CMAKE_CURRENT_SOURCE_DIR}/src/*.cpp"
)
add_library(${PROJECT_NAME} SHARED ${SOURCES})

# Geode SDK must be installed and GEODE_SDK must point to its directory.
if (NOT DEFINED ENV{GEODE_SDK})
    message(FATAL_ERROR
        "GEODE_SDK is not set. Install the Geode SDK and set GEODE_SDK to its folder."
    )
endif()

message(STATUS "Using Geode SDK: $ENV{GEODE_SDK}")
add_subdirectory("$ENV{GEODE_SDK}" "${CMAKE_CURRENT_BINARY_DIR}/geode")

# This configures the correct mod-id output name, platform suffix,
# resource packaging and .geode package target.
setup_geode_mod(${PROJECT_NAME})
