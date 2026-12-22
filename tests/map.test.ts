import assert from "node:assert/strict";
import { test } from "node:test";
import { CHORES, NOTES, SPOTS } from "@/game/content";
import { DOG_STOPS } from "@/game/engine";
import { BINS, BREAKER, DESK, roomAt } from "@/game/world";
import { distancesTo, steps } from "../tools/walker";

const START = { x: 1465, y: 890 };
const places: [string, number, number, number][] = [
  ...CHORES.map((c): [string, number, number, number] => [c.name, c.x, c.y, 70]),
  ...SPOTS.map((s): [string, number, number, number] => [s.name, s.x, s.y, 70]),
  ...NOTES.map((n, i): [string, number, number, number] => [`sticky note ${i + 1}`, n.x, n.y, 44]),
  ...DOG_STOPS.map((d, i): [string, number, number, number] => [`paw mark ${i + 1}`, d.x, d.y, 70]),
  ["the bins", BINS.x, BINS.y, 85], ["the breaker", BREAKER.x, BREAKER.y, 70], ["the desk", DESK.x, DESK.y, 112], ["the ice cream van", 1465, 1405, 70],
];

for (const [name, x, y, reach] of places) {
  test(`you can walk from the hallway to ${name}`, () => {
    assert.ok(steps(distancesTo(x, y, reach), START.x, START.y) >= 0, `${name} at ${x}, ${y} is walled in`);
  });
}

test("the rooms have the right names", () => {
  assert.equal(roomAt(1465, 890), "Hallway");
  assert.equal(roomAt(DESK.x, DESK.y), "Your desk");
  assert.equal(roomAt(400, 800), "Garden");
  assert.equal(roomAt(2300, 700), "Garage");
});
