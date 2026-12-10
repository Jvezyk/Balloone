#include "drive/controller.h"
#include <cassert>
#include <climits>

void expect(drive::Wheels wheels, int left, int right) {
    assert(wheels.left == left && wheels.right == right);
}

int main() {
    drive::Controller car;
    expect(car.output(0), 0, 0);
    car.command(60, 0, 10);
    expect(car.output(10), 60, 60);
    car.command(-60, 0, 20);
    expect(car.output(20), -60, -60);
    car.command(0, 50, 30);
    expect(car.output(30), 50, -50);
    car.command(60, -20, 40);
    expect(car.output(40), 40, 80);
    car.command(100, 50, 50);
    expect(car.output(50), 100, 33);
    car.command(4, -5, 60);
    expect(car.output(60), 0, 0);
    car.command(90, 0, UINT32_MAX - 100);
    expect(car.output(198), 90, 90);
    expect(car.output(199), 0, 0);
    car.command(70, 0, 200);
    assert(!car.command(INT_MIN, 0, 201));
    expect(car.output(202), 0, 0);
    car.command(50, 0, 300);
    car.stop();
    expect(car.output(301), 0, 0);
}
