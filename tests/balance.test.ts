import assert from "node:assert/strict";
import { test } from "node:test";
import { playEvening, type Style } from "../tools/bots";

const EVENINGS = 16;
const play = (style: Style, night = 1) => {
  const runs = Array.from({ length: EVENINGS }, (_, i) => playEvening({ style, seed: i * 7919 + 13, night, debt: night > 1 ? 2 : 0 }));
  const avg = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
  return { wins: avg((r) => Number(r.win)), points: avg((r) => r.points), stuck: Math.max(...runs.map((r) => r.stuck)), project: avg((r) => r.done) };
};

test("the point of the game holds: honest work wins, larping loses", () => {
  const honest = play("honest"), guesser = play("guesser"), larper = play("larper");
  assert.ok(honest.wins >= 0.9, `an honest evening should be winnable, was ${honest.wins}`);
  assert.equal(larper.wins, 0, "nobody finishes by doing every chore first");
  assert.ok(honest.points > guesser.points && guesser.points > larper.points);
});

test("later nights are harder", () => {
  assert.ok(play("honest", 6).points < play("honest", 1).points);
});

test("no robot gets trapped in the furniture", () => {
  assert.ok(play("honest").stuck < 30);
});
