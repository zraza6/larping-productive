/** Robots that play whole evenings through the same rules as a person. */
import { CHORES, chore, type ChoreId } from "../src/game/content";
import {
  DOG_STOPS, LAWN_COLS, act, answerAsk, answerMom, createGame, finishChore, finished, nearDesk, nearest, needsLeft, notNow, resolveCall, score,
  shake, update, type Game, type Mode,
} from "../src/game/engine";
import { planLocally } from "../src/game/plan";
import { BINS, BREAKER, DESK, LAWN } from "../src/game/world";
import { direction, distancesTo, steps } from "./walker";

/** honest reads the note, guesser mixes chores at random with the project, larper does every chore first. */
export type Style = "honest" | "guesser" | "larper";
type Goal = { x: number; y: number; id: string };

const maps = new Map<string, Int32Array>();
/** Gets as close as the furniture allows. */
function mapTo(x: number, y: number, reaches: number[]) {
  const key = `${Math.round(x / 20)}:${Math.round(y / 20)}:${reaches[0]}`;
  let m = maps.get(key);
  for (const reach of m ? [] : reaches) {
    m = distancesTo(x, y, reach);
    if (steps(m, 1465, 890) >= 0) break;
  }
  maps.set(key, m!);
  return m!;
}

function closest<T extends { x: number; y: number }>(list: T[], g: Game): T {
  const d = (p: T) => Math.hypot(p.x - g.player.x, p.y - g.player.y);
  return list.reduce((a, b) => (d(a) < d(b) ? a : b));
}

function goal(g: Game, style: Style, dice: () => number, queue: ChoreId[]): Goal {
  if (g.task?.id === "trash") return { ...BINS, id: "bins" };
  if (g.task?.id === "dog") return { ...DOG_STOPS[g.task.stop], id: "paw" };
  if (g.task?.id === "vacuum") return { ...closest(g.task.bunnies, g), id: "bunny" };
  if (g.task?.id === "mow") {
    const tall = [...g.mowed.keys()].filter((k) => !g.mowed[k])
      .map((k) => ({ x: LAWN.x + ((k % LAWN_COLS) + 0.5) * 23, y: LAWN.y + (Math.floor(k / LAWN_COLS) + 0.5) * 23, id: "grass" }))
      .filter((p) => Math.hypot(p.x - g.player.x, p.y - g.player.y) > 40);
    return closest(tall, g);
  }
  if (g.power > 0 && style === "honest" && !finished(g)) return { ...BREAKER, id: "breaker" };
  const needed = needsLeft(g).sort((a, b) => Number(b === "trash") - Number(a === "trash"))[0];
  const next = style === "honest" ? needed : queue.find((id) => !g.choresDone.includes(id));
  const busy = style === "larper" || (style === "guesser" && dice() < 0.5) || (style === "honest" && (finished(g) || g.done >= 3 || next === "trash"));
  const id = next && busy ? next : finished(g) ? needed : undefined;
  return id ? { x: chore(id).x, y: chore(id).y, id } : { ...DESK, id: "desk" };
}

export function playEvening(o: { style: Style; seed: number; night?: number; debt?: number; mode?: Mode; reflex?: number }) {
  let s = o.seed + 1;
  const dice = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const g = createGame({
    mode: o.mode ?? "daily", night: o.night ?? 1, debt: o.debt ?? 0, seed: o.seed, hero: "a", plan: planLocally("my database project"),
  });
  const queue = CHORES.map((c) => ({ id: c.id, r: dice() })).sort((a, b) => a.r - b.r).map((c) => c.id);
  const dt = 1 / 30, reflex = o.reflex ?? 0.75;
  let target: Goal | null = null, rethink = 0, mini = 0, mash = 0, calls = 0, stuck = 0;
  for (let t = 0; t < 900 && g.phase !== "over"; t += dt) {
    g.sounds.length = 0;
    if (g.phase === "ask") answerAsk(g, target?.id === g.ask!.id);
    if (g.phase === "mini" && (mini += dt) > 13) {
      mini = 0;
      finishChore(g, g.mini!, 0.8);
    }
    if (g.phase === "mom") answerMom(g, false);
    if (g.phase === "call") {
      calls++;
      resolveCall(g, o.style !== "larper");
    }
    if (g.grab && (mash += dt) > 0.24) {
      mash = 0;
      if (dice() < reflex) shake(g);
    }
    if (g.pulseCooldown <= 0 && dice() < 0.12 && g.pings.some((p) => p.warn <= 0 && Math.hypot(p.x - g.player.x, p.y - g.player.y) < 150)) notNow(g);
    if ((rethink -= dt) <= 0 || !target || (target.id === "desk" && finished(g))) {
      target = goal(g, o.style, dice, queue);
      rethink = g.task ? 0.3 : 2.5;
    }
    const atDesk = target.id === "desk" && nearDesk(g);
    if (atDesk && g.catOnDesk) act(g);
    if (!atDesk && g.phase === "play" && !g.grab && (target.id === "bins" || nearest(g)?.id === target.id)) {
      act(g);
      rethink = 0;
    }
    const reach = target.id === "desk" ? [100] : [18, 30, 44, 58, 72];
    const way = atDesk ? { dx: 0, dy: 0 } : direction(mapTo(target.x, target.y, reach), g.player.x, g.player.y);
    const { x, y } = g.player;
    update(g, dt, { ...way, act: atDesk });
    if (!atDesk && g.phase === "play" && Math.hypot(g.player.x - x, g.player.y - y) < 0.01) stuck += dt;
  }
  return {
    game: g, calls, stuck, seconds: g.elapsed, win: finished(g) && needsLeft(g).length === 0 && g.missed.length === 0, done: g.done / g.steps,
    chores: g.needs.filter((id) => g.choresDone.includes(id)).length, points: score(g, o.style !== "larper"),
  };
}
