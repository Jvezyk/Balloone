#pragma once

#include <algorithm>
#include <cstdlib>
#include <cstdint>

namespace drive {

struct Wheels {
    int left;
    int right;
};

// Signed percentages: positive means wheel moves the chassis forward.
class Controller {
public:
    static constexpr std::uint32_t timeout_ms = 300;

    bool command(int throttle, int steering, std::uint32_t now_ms) {
        if (std::abs(static_cast<long long>(throttle)) > 100 ||
            std::abs(static_cast<long long>(steering)) > 100) {
            stop();
            return false;
        }
        if (std::abs(throttle) <= 5) throttle = 0;
        if (std::abs(steering) <= 5) steering = 0;
        const int left = throttle + steering;
        const int right = throttle - steering;
        const int scale = std::max({100, std::abs(left), std::abs(right)});
        wheels_ = {left * 100 / scale, right * 100 / scale};
        last_command_ms_ = now_ms;
        return true;
    }

    Wheels output(std::uint32_t now_ms) {
        if (now_ms - last_command_ms_ >= timeout_ms) stop();
        return wheels_;
    }

    void stop() { wheels_ = {0, 0}; }

private:
    Wheels wheels_{0, 0};
    std::uint32_t last_command_ms_ = 0;
};

}
