import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { CHORES, PINGS } from "@/game/content";
import {
  EVENING_MINUTES, act, answerAsk, cameBack, createGame, finishChore, needsLeft, notNow, reflection, resolveCall, score, shake, tonight, update,
  type Game,
} from "@/game/engine";
import { planLocally } from "@/game/plan";
import { DESK } from "@/game/world";

const still = { dx: 0, dy: 0, act: false };
let g: Game;
const run = (seconds: number, input = still) => {
  for (let t = 0; t < seconds; t += 1 / 60) update(g, 1 / 60, input);
};
const evening = (seed = 5) => createGame({ mode: "daily", night: 1, debt: 0, seed, hero: "a", plan: planLocally("my database project") });

beforeEach(() => {
  g = evening();
  g.events = [];
  g.spawnIn = 1e9;
});

test("the same seed gives everyone the same evening", () => {
  assert.deepEqual(tonight(20261222), tonight(20261222));
  assert.notDeepEqual(tonight(1), tonight(2));
  assert.equal(new Set(tonight(77).needs).size, 3);
});

test("holding the button at the desk finishes a real step", () => {
  Object.assign(g.player, { x: DESK.x, y: DESK.y + 75 });
  run(7, { ...still, act: true });
  assert.ok(g.done >= 1);
  assert.ok(g.feels < 10, "real work lowers the feeling of being productive");
});

test("the project grows when you avoid it", () => {
  const before = g.steps;
  run(55);
  assert.equal(g.steps, before + 1);
});

test("chores on the note are legit, everything else is larp", () => {
  const needed = g.needs[0], fake = CHORES.find((c) => !g.needs.includes(c.id))!.id;
  finishChore(g, needed, 1);
  assert.equal(g.larps.length, 0);
  assert.ok(!needsLeft(g).includes(needed));
  const feels = g.feels;
  finishChore(g, fake, 1);
  assert.equal(g.larps.length, 1);
  assert.equal(g.feels, feels + 30);
});

test("a message that catches you can be shaken off without any larp", () => {
  g.grab = { tier: 3, presses: 0, left: 2, text: "URGENT" };
  const feels = g.feels;
  for (let i = 0; i < PINGS[3].mash; i++) shake(g);
  assert.equal(g.grab, null);
  assert.equal(g.stats.resets, 1);
  assert.ok(g.feels <= feels);
});

test("a message you do not shake off costs time and adds larp", () => {
  g.grab = { tier: 2, presses: 0, left: 0.05, text: "flash sale" };
  const { feels, time } = g;
  run(0.2);
  assert.equal(g.stats.hits, 1);
  assert.equal(Math.round(g.feels - feels), PINGS[2].feels);
  assert.ok(g.time - time >= PINGS[2].minutes);
});

test("the more serious a message pretends to be, the faster it flies", () => {
  for (let i = 1; i < PINGS.length; i++) {
    assert.ok(PINGS[i].speed > PINGS[i - 1].speed);
    assert.ok(PINGS[i].feels > PINGS[i - 1].feels);
    assert.ok(PINGS[i].mash > PINGS[i - 1].mash);
  }
});

test("'Not now' clears messages nearby and then needs to recharge", () => {
  g.pings = [
    { x: g.player.x + 80, y: g.player.y - 50, vx: 0, vy: 0, tier: 0, text: "near", age: 1, warn: 0 },
    { x: g.player.x + 900, y: g.player.y, vx: 0, vy: 0, tier: 0, text: "far", age: 1, warn: 0 },
  ];
  notNow(g);
  assert.deepEqual(g.pings.map((p) => p.text), ["far"]);
  g.pings[0].x = g.player.x;
  notNow(g);
  assert.equal(g.pings.length, 1, "no second wave while recharging");
});

test("touching grass resets the larp", () => {
  Object.assign(g.player, { x: 700, y: 1250 });
  g.feels = 80;
  run(1.8, { ...still, act: true });
  assert.equal(g.feels, 0);
  assert.equal(g.stats.grass, 1);
});

test("Tomorrow You calls at 100%, and honesty buys time", () => {
  g.time = 100;
  g.feels = 100;
  run(0.05);
  assert.equal(g.phase, "call");
  resolveCall(g, true);
  assert.equal(g.phase, "play");
  assert.ok(g.time < 100);
  g.feels = 100;
  run(0.05);
  const { steps } = g;
  resolveCall(g, false);
  assert.equal(g.steps, steps + 1, "a lie makes the project bigger");
});

test("really leaving the browser tab counts as a distraction", () => {
  const { feels } = g;
  cameBack(g, 1);
  assert.equal(g.stats.away, 0, "a blink is forgiven");
  cameBack(g, 20);
  assert.equal(g.stats.away, 1);
  assert.ok(g.feels > feels);
});

test("the mirror shows the truth, not the feeling", () => {
  assert.equal(reflection(g), "tom");
  g.feels = 60;
  assert.equal(reflection(g), "guru");
  g.feels = 10;
  g.done = g.steps;
  assert.equal(reflection(g), "proud");
});

test("asking never spoils whether a chore matters", () => {
  const c = CHORES.find((x) => x.play !== "world")!;
  Object.assign(g.player, { x: c.x, y: c.y });
  act(g);
  assert.equal(g.phase, "ask");
  answerAsk(g, true);
  assert.equal(g.phase, "mini");
  assert.equal(g.mini, c.id);
});

test("midnight ends the evening, even in the middle of a mini-game", () => {
  g.phase = "mini";
  g.mini = "dishes";
  g.time = EVENING_MINUTES - 0.1;
  run(1);
  assert.equal(g.phase, "over");
  assert.equal(g.mini, null);
});

test("no clock means no midnight", () => {
  g = createGame({ mode: "chill", night: 1, debt: 0, seed: 5, hero: "a", plan: planLocally("") });
  g.events = [];
  g.spawnIn = 1e9;
  run(30);
  assert.equal(g.time, 0);
});

test("being honest is worth twenty percent", () => {
  g.done = 5;
  assert.equal(score(g, true), Math.round(score(g, false) * 1.2));
});
