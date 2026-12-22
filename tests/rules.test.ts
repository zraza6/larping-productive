/** The rules of one evening, checked without a screen. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { CHORES, LURES, chore, sameThing } from "../src/game/content";
import {
  ANGRY_HP, BOSS_HP, CHASE_HP, EVENING_MINUTES, PARKED, act, agenda, bossPhase, cameBack, createGame, finishChore, goalText, hash, leaveMirror, lure, marks, notNow, pressDuel, reflection, resolveCall, score,
  objective, open, shake, strike, toggleTorch, tonight, update, type Game,
} from "../src/game/engine";
import { planLocally } from "../src/game/house-rules";
import { DESK, STAIRS, TORCH, upstairs } from "../src/game/world";

const game = (seed = 7) => createGame({ mode: "daily", night: 1, seed, hero: "a", plan: planLocally("exam") });
const run = (g: Game, seconds: number, input = { dx: 0, dy: 0, act: false }) => {
  for (let t = 0; t < seconds; t += 1 / 60) update(g, 1 / 60, input);
};
/** Quiet house: nothing flies, nothing pulls, no surprises. */
function calm(seed = 7) {
  const g = game(seed);
  g.spawnIn = 9999;
  g.lures = [];
  g.events = [];
  g.boss.drop = 0;
  return g;
}
function atDesk() {
  const g = calm();
  Object.assign(g.player, { x: DESK.x - 80, y: DESK.y + 20 });
  act(g);
  assert.ok(g.duel, "standing at the desk starts a duel");
  return g;
}
const finishLine = (g: Game) => {
  const n = g.duel!.keys.length;
  for (let i = 0; i < n; i++) pressDuel(g, g.duel!.keys[g.duel!.at]);
};

test("tonight is the same for everyone, and different tomorrow", () => {
  assert.deepEqual(tonight(hash("2026-12-22")), tonight(hash("2026-12-22")));
  assert.notDeepEqual(tonight(hash("2026-12-22")), tonight(hash("2026-12-23")));
});

test("a thousand evenings: three different legit chores, enough lures, never on top of each other", () => {
  for (let i = 0; i < 1000; i++) {
    const t = tonight(hash(`day-${i}`));
    assert.equal(new Set(t.legit).size, 3);
    assert.ok(new Set(t.lures).size === t.lures.length && t.lures.length >= 6);
    for (const l of t.lures) for (const c of t.legit) assert.ok(!sameThing(l, c), `${l} is both red and green`);
    assert.ok(t.legit.filter((id) => CHORES.find((c) => c.id === id)!.play === "world").length <= 1, "at most one long walk");
  }
});

test("a flawless line at the desk is a real hit", () => {
  const g = atDesk();
  finishLine(g);
  run(g, 1.5);
  assert.equal(g.boss.hp, BOSS_HP - 1);
  assert.equal(g.steps, 1);
  assert.equal(g.streak, 1);
});

test("three flawless lines: the last one hits twice, then he throws you out until you do something legit", () => {
  const g = atDesk();
  finishLine(g);
  finishLine(g);
  finishLine(g);
  assert.equal(g.duel, null);
  run(g, 2);
  assert.equal(g.boss.hp, BOSS_HP - 4);
  assert.ok(g.blocked > 0 && Math.hypot(g.player.x - DESK.x, g.player.y - DESK.y) > 122, "out of the study");
  finishChore(g, g.legit[0], 1);
  assert.equal(g.blocked, 0);
});

test("the first time he throws you out, Tomorrow You calls, and only that time", () => {
  const g = atDesk();
  for (let i = 0; i < 3; i++) finishLine(g);
  assert.equal(g.phase, "play", "first you see him sit down");
  run(g, 2.5);
  assert.equal(g.phase, "call");
  assert.ok(g.time < 60, "well inside the first real minute");
  resolveCall(g, true);
  assert.ok(g.blocked > 0, "being honest does not move him off the keyboard");
  finishChore(g, g.legit[0], 1);
  Object.assign(g.player, { x: DESK.x - 80, y: DESK.y + 20, stun: 0 });
  act(g);
  for (let i = 0; i < 3 && g.duel; i++) finishLine(g);
  run(g, 3);
  assert.equal(g.phase, "play", "no second call for the same thing");
});

test("someone who never sits down to work still gets the call, with and without a clock", () => {
  for (const mode of ["daily", "chill"] as const) {
    const g = createGame({ mode, night: 1, seed: 7, hero: "a", plan: planLocally("exam") });
    Object.assign(g, { spawnIn: 9999, lures: [], events: [] });
    run(g, 110);
    assert.equal(g.phase, "call", mode);
  }
});

test("a wrong key costs the streak, not the evening", () => {
  const g = atDesk();
  finishLine(g);
  const right = g.duel!.keys[0];
  pressDuel(g, right === "up" ? "down" : "up");
  assert.equal(g.streak, 0);
  assert.ok(g.duel, "you can keep typing");
});

test("a real chore hits him twice and takes some costume off", () => {
  const g = calm();
  g.feels = 60;
  finishChore(g, g.legit[0], 1);
  run(g, 2);
  assert.equal(g.boss.hp, BOSS_HP - 2);
  assert.ok(g.feels < 60);
});

test("a red thing pulls you in, feeds him and costs time", () => {
  const g = calm();
  g.lures = [{ id: "tv", awake: 0, asleep: 0, pulling: false, spoke: false }];
  const at = lure("tv"), before = g.time;
  Object.assign(g.player, { x: at.x + 60, y: at.y + 20 });
  run(g, 3);
  assert.ok(g.trance || g.larps.length, "standing still next to it is enough");
  run(g, 4);
  assert.deepEqual(g.larps, [at.excuse]);
  assert.equal(g.boss.hp, BOSS_HP + 1);
  assert.ok(g.vibes >= 500 && g.feels > 20);
  assert.ok(g.time > before + 12);
});

for (const l of LURES) {
  test(`you can always walk away from: ${l.id}`, () => {
    const g = calm();
    g.lures = [{ id: l.id, awake: 1, asleep: 0, pulling: true, spoke: true }];
    let escaped = false;
    // From fifty steps away at least one direction has to lead out, against the pull.
    for (let a = 0; a < 16 && !escaped; a++) {
      const dir = { dx: Math.cos((a / 16) * 2 * Math.PI), dy: Math.sin((a / 16) * 2 * Math.PI), act: false };
      Object.assign(g.player, { x: l.x + dir.dx * 60, y: l.y + dir.dy * 60, boost: 0 });
      g.trance = null;
      g.lures[0].asleep = 0;
      run(g, 1.4, dir);
      escaped = !g.trance && Math.hypot(g.player.x - l.x, g.player.y - l.y) > 185;
    }
    assert.ok(escaped);
  });
}

test("NOT NOW puts red things to sleep and sends messages away", () => {
  const g = calm();
  g.lures = [{ id: "tv", awake: 1, asleep: 0, pulling: true, spoke: true }];
  const at = lure("tv");
  Object.assign(g.player, { x: at.x + 90, y: at.y });
  g.pings = [{ x: g.player.x + 60, y: g.player.y, vx: 0, vy: 0, tier: 1, text: "hey", age: 0, warn: 0 }];
  notNow(g);
  assert.equal(g.pings.length, 0);
  assert.ok(g.lures[0].asleep > 5);
  assert.equal(g.stats.sent, 1);
});

test("shaking a message off in time means no larp at all", () => {
  const g = calm();
  g.grab = { tier: 1, presses: 0, left: 3, text: "u up?" };
  g.feels = 30;
  for (let i = 0; i < 20 && g.grab; i++) shake(g);
  assert.equal(g.grab, null);
  assert.ok(g.feels < 30);
  assert.equal(g.stats.hits, 0);
});

test("he gets angry, then small, and the last hits have to be caught", () => {
  const g = calm();
  strike(g, BOSS_HP - ANGRY_HP);
  run(g, 3);
  assert.equal(bossPhase(g), 2);
  strike(g, ANGRY_HP - CHASE_HP);
  run(g, 4);
  assert.equal(bossPhase(g), 3);
  // Paper alone never finishes him.
  g.player.x = 100;
  g.player.y = 200;
  strike(g, 9);
  run(g, 0.4);
  for (let t = 0; t < 3; t += 1 / 60) {
    g.player.x = 100;
    g.player.y = 200;
    update(g, 1 / 60, { dx: 0, dy: 0, act: false });
  }
  assert.equal(g.boss.hp, 1);
  assert.equal(g.phase, "play");
  Object.assign(g.player, { x: g.boss.x, y: g.boss.y });
  g.boss.caught = 0;
  run(g, 0.2);
  assert.equal(g.boss.hp, 0);
  assert.equal(g.phase, "send");
});

test("feeding him in the end makes him grow back", () => {
  const g = calm();
  g.boss.hp = CHASE_HP;
  g.flyers.push({ x: 0, y: 0, age: 0, time: 0.1, sprite: "fx-mask", damage: -1 });
  run(g, 0.3);
  assert.equal(bossPhase(g), 2);
});

test("a full costume makes Tomorrow You call, and honesty buys time back", () => {
  const g = calm();
  g.time = 100;
  g.feels = 100;
  run(g, 0.1);
  assert.equal(g.phase, "call");
  resolveCall(g, true);
  assert.equal(g.feels, 0);
  assert.ok(g.time < 85);
  const h = calm();
  h.feels = 100;
  run(h, 0.1);
  resolveCall(h, false);
  assert.equal(h.boss.hp, BOSS_HP + 2);
});

test("the mirror shows what happened, not what it felt like", () => {
  const g = calm();
  assert.equal(reflection(g), "tom");
  g.damage = 6;
  assert.equal(reflection(g), "proud");
  g.feels = 80;
  assert.equal(reflection(g), "guru");
  g.phase = "mirror";
  leaveMirror(g);
  assert.ok(g.feels < 40);
});

test("vibes are worth exactly nothing", () => {
  const g = calm();
  const before = score(g);
  g.vibes = 999_999;
  assert.equal(score(g), before);
});

test("really leaving the browser tab counts as a larp", () => {
  const g = calm();
  cameBack(g, 20);
  assert.equal(g.stats.away, 1);
  assert.ok(g.feels > 0);
});

test("you can drive home: the car goes through the garage door and stops in its place", () => {
  const g = createGame({ mode: "daily", night: 1, seed: 7, hero: "a", plan: planLocally("exam"), drive: true });
  assert.equal(objective(g)?.x, PARKED.x);
  const way = [[2280, 1580], [2420, 1420], [2428, 1100], [2428, 880]];
  for (let t = 0; t < 40 && g.phase === "drive"; t += 1 / 60) {
    const [x, y] = way[0], off = Math.atan2(y - g.car.y, x - g.car.x) - g.car.a;
    if (way.length > 1 && Math.hypot(x - g.car.x, y - g.car.y) < 90) way.shift();
    update(g, 1 / 60, { dx: Math.max(-1, Math.min(1, Math.atan2(Math.sin(off), Math.cos(off)) * 3)), dy: g.car.v > 170 ? 0 : -1, act: false });
  }
  assert.equal(g.phase, "play");
  assert.deepEqual([g.car.x, g.car.y], [PARKED.x, PARKED.y]);
  assert.ok(open(g.player.x, g.player.y), "you can get out");
});

test("the list always has exactly one next step, wherever you are in the day", () => {
  const g = game();
  const next = () => agenda(g).filter((s) => s.state === "now").length;
  assert.equal(next(), 1);
  g.blocked = 9;
  assert.equal(next(), 1);
  g.boss.hp = 2;
  assert.equal(next(), 1);
});

test("the flashlight waits in the kitchen, and only shines when you have it", () => {
  const g = calm();
  toggleTorch(g);
  assert.ok(!g.torchOn);
  Object.assign(g.player, { x: TORCH.x, y: TORCH.y });
  act(g);
  assert.ok(g.torch && g.torchOn);
  toggleTorch(g);
  assert.ok(!g.torchOn);
});

test("midnight ends the evening, except without a clock", () => {
  const g = calm();
  g.time = EVENING_MINUTES - 0.1;
  run(g, 1);
  assert.equal(g.phase, "over");
  const chill = createGame({ mode: "chill", night: 1, seed: 3, hero: "b", plan: planLocally("job") });
  run(chill, 5);
  assert.equal(chill.time, 0);
});

test("walking onto the stairs takes you to the other floor and back, and messages stay behind", () => {
  const g = calm();
  Object.assign(g.player, { x: STAIRS[0].x, y: STAIRS[0].y });
  g.pings.push({ x: 1300, y: 900, vx: 0, vy: 0, tier: 0, text: "lol", age: 0, warn: 0 });
  for (let i = 0; i < 40; i++) update(g, 1 / 30, { dx: 0, dy: 0, act: false });
  assert.ok(upstairs(g.player));
  assert.equal(g.pings.length, 0);
  assert.equal(g.climb, 0);
  Object.assign(g.player, { x: STAIRS[1].x, y: STAIRS[1].y });
  for (let i = 0; i < 40; i++) update(g, 1 / 30, { dx: 0, dy: 0, act: false });
  assert.ok(!upstairs(g.player));
});

test("he cannot throw paper through the ceiling", () => {
  const g = calm();
  g.boss.hp = ANGRY_HP;
  g.boss.drop = 0;
  Object.assign(g.player, STAIRS[1].out);
  for (let i = 0; i < 400; i++) update(g, 1 / 30, { dx: 0, dy: 0, act: false });
  assert.equal(g.stats.bonked, 0);
  assert.equal(g.balls.length, 0);
});

test("the map always knows one thing to do, and shows you, him and tonight's chores", () => {
  const g = calm();
  assert.match(goalText(g), /desk/);
  const pins = marks(g);
  for (const kind of ["you", "boss", "goal"]) assert.equal(pins.filter((m) => m.kind === kind).length, 1);
  assert.equal(pins.filter((m) => m.kind === "chore").length, 3);
  g.blocked = 9;
  assert.match(goalText(g), /real/);
  g.boss.hp = 2;
  assert.match(goalText(g), /Catch/);
});

test("every evening keeps three living things upstairs, and the stairs are worth it most nights", () => {
  let high = 0;
  for (let i = 0; i < 200; i++) {
    const t = tonight(hash(`night-${i}`));
    assert.equal(t.lures.filter((id) => upstairs(lure(id))).length, 3);
    assert.equal(new Set(t.legit).size, 3);
    if (t.legit.some((id) => upstairs(chore(id)))) high++;
  }
  assert.ok(high > 120, `only ${high} of 200`);
});
