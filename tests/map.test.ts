/** Everything a player can be sent to has to be reachable on foot. */
import assert from "node:assert/strict";
import { test } from "node:test";
import atlas from "../src/game/atlas.json" with { type: "json" };
import { CHORES, FOODS, HELPERS, LURES, NOTES, TASKS } from "../src/game/content";
import { DOG_STOPS } from "../src/game/engine";
import { distancesTo, mapTo, steps, trail } from "../src/game/path";
import { BALCONY, BINS, BREAKER, DESK, STAIRS, upstairs } from "../src/game/world";

const START = { x: 1465, y: 890 };
const rects = atlas.rects as Record<string, number[]>;
const canReach = (p: { x: number; y: number }, within: number) => steps(distancesTo(p.x, p.y, within), START.x, START.y) >= 0;

for (const c of CHORES) test(`you can walk to: ${c.name}`, () => assert.ok(canReach(c, 72)));
for (const h of HELPERS) test(`you can walk to: ${h.name}`, () => assert.ok(canReach(h, 72)));
for (const l of LURES) test(`${l.id} can catch you`, () => assert.ok(canReach(l, 34), `${l.x},${l.y} is behind furniture`));
for (const [i, n] of NOTES.entries()) test(`you can pick up sticky note ${i + 1}`, () => assert.ok(canReach(n, 40)));

test("the desk, the bins, the breaker, the van and the paw marks are reachable", () => {
  assert.ok(canReach(DESK, 110));
  assert.ok(canReach(BINS, 85));
  assert.ok(canReach(BREAKER, 72));
  assert.ok(canReach({ x: 1465, y: 1405 }, 72));
  for (const s of DOG_STOPS) assert.ok(canReach(s, 70));
});

test("the green trail leads from the start towards the desk", () => {
  const way = mapTo(DESK.x, DESK.y), marks = trail(way, START.x, START.y);
  assert.ok(marks.length >= 3);
  assert.ok(steps(way, marks[marks.length - 1].x, marks[marks.length - 1].y) < steps(way, START.x, START.y));
});

test("every picture the game asks for exists in the atlas", () => {
  const names = [
    ...CHORES.map((c) => c.icon), ...HELPERS.map((h) => h.icon), ...FOODS, ...TASKS.map((t) => `task-${t.id}`), ...LURES.flatMap((l) => [`${l.id}0`, `${l.id}1`]),
    ...["walk0", "walk1", "aim", "throw", "hurt", "laugh", "jump", "eat", "run0", "run1", "caught", "star"].map((p) => `boss-${p}`),
    ...["paper", "star", "puff", "mask", "yes", "no", "button", "pressed", "pot", "mic", "clock"].map((p) => `fx-${p}`),
    ...[0, 1, 2, 3].flatMap((t) => [`ping${t}a`, `ping${t}b`]), "proj-smug", "proj-look", "proj-worry", "proj-angry", "proj-cry",
  ];
  for (const n of names) assert.ok(rects[n], `missing picture: ${n}`);
});

test("the stairs connect both floors, and nothing else does", () => {
  const [foot, top] = STAIRS;
  assert.ok(!upstairs(foot) && upstairs(top));
  for (const s of STAIRS) assert.ok(canReach(s, 24));
  // Where you come out you can stand, and you are not on the stairs again.
  for (const s of STAIRS) assert.ok(steps(mapTo(START.x, START.y), s.out.x, s.out.y) >= 0 && Math.hypot(s.out.x - s.x, s.out.y - s.y) > 40);
  // The way from the hallway to the balcony is long, so it did not go through a ceiling.
  assert.ok(steps(mapTo(BALCONY.x, BALCONY.y), START.x, START.y) > 20);
});
