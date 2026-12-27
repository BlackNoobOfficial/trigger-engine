# Fixes v0.1.3

- Added the missing `add_subdirectory($ENV{GEODE_SDK} ...)` step from the official Geode CMake project structure.
- Added a clear configuration error when `GEODE_SDK` is not set.
- CMake now uses `setup_geode_mod()` after loading the SDK, which applies the mod ID as output name and the platform-specific suffix and creates the `.geode` packaging target.
- Updated mod version to v0.1.3.
- Replaced the sprite wildcard with explicit PNG resource paths.
- Target metadata remains Geode 6.1.0 / Geometry Dash Android 2.2091.
