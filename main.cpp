#include <Geode/Geode.hpp>

using namespace geode::prelude;

// Initial native Geode entry point.
// The trigger editor/runtime will be implemented in this C++ project in later steps.
$on_mod(Loaded) {
    log::info("Creators Trigger Engine loaded (Geode v6.1.0 target).");
}
