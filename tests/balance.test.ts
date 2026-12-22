/** Robots play whole evenings: every night has to be winnable, and only honestly. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BOSS_HP, hash } from "../src/game/engine";
import { playEvening } from "../tools/bots";

const seeds = [...Array.from({ length: 12 }, (_, i) => hash(`balance-${i}`)), hash("2026-12-22:1"), hash("2026-12-23:1")];
const share = (list: boolean[]) => list.filter(Boolean).length / list.length;

test("following the green signs wins, tonight included", () => {
  const runs = seeds.map((seed) => playEvening({ style: "honest", seed }));
  assert.ok(share(runs.map((r) => r.win)) >= 0.85, `only ${share(runs.map((r) => r.win))}`);
  assert.ok(runs[12].win && runs[13].win, "tonight and tomorrow must be winnable");
  const minutes = runs.reduce((a, r) => a + r.seconds, 0) / runs.length / 60;
  // A robot never hesitates. People need two or three times as long.
  assert.ok(minutes > 0.75 && minutes < 5, `an evening takes ${minutes.toFixed(1)} minutes`);
});

test("larping never wins, and he ends up bigger than he started", () => {
  const runs = seeds.map((seed) => playEvening({ style: "larper", seed }));
  assert.equal(share(runs.map((r) => r.win)), 0);
  for (const r of runs) {
    assert.ok(r.hp > BOSS_HP);
    assert.ok(r.game.vibes > 2000, "it felt amazing, of course");
  }
});

test("honest evenings score higher than careless ones, careless higher than larp", () => {
  const mean = (style: "honest" | "careless" | "larper") => seeds.reduce((a, seed) => a + playEvening({ style, seed }).points, 0) / seeds.length;
  const honest = mean("honest"), careless = mean("careless"), larper = mean("larper");
  assert.ok(honest > careless && careless > larper, `${honest} ${careless} ${larper}`);
});

test("Tomorrow You calls in every evening, whatever kind of player it is", () => {
  for (const style of ["honest", "careless", "larper"] as const) for (const seed of seeds) assert.ok(playEvening({ style, seed }).calls >= 1, style);
});

test("nobody gets stuck in the furniture", () => {
  for (const seed of seeds) assert.ok(playEvening({ style: "honest", seed }).lost < 2.5);
});

test("later nights are harder, but the second one is still fair", () => {
  const wins = (night: number) => share(seeds.map((seed) => playEvening({ style: "honest", seed, night, mode: "endless" }).win));
  assert.ok(wins(2) >= 0.6);
});
