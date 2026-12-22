/** Robots that play whole evenings through the same rules as a person. */
import { PINGS } from "../src/game/content";
import {
  LAWN_COLS, act, answerMom, atBins, beaten, bossPhase, createGame, finishChore, lure, nearDesk, nearest, notNow, objective, pressDuel, resolveCall,
  score, shake, update, type Game, type Mode,
} from "../src/game/engine";
import { planLocally } from "../src/game/house-rules";
import { direction, mapTo } from "../src/game/path";
import { LAWN } from "../src/game/world";

/**
 * honest follows the green signs and pushes red things away.
 * careless follows the green signs too, but gives in to a red one every now and then.
 * larper only does what feels productive.
 */
export type Style = "honest" | "careless" | "larper";
export type Result = ReturnType<typeof playEvening>;

/** Where this robot wants to be right now. */
function target(g: Game, style: Style, weak: boolean): { x: number; y: number } | null {
  if (g.task?.id === "mow") {
    let best = null, near = Infinity;
    for (const [k, cut] of g.mowed.entries()) {
      if (cut) continue;
      const x = LAWN.x + ((k % LAWN_COLS) + 0.5) * 23, y = LAWN.y + (Math.floor(k / LAWN_COLS) + 0.5) * 23, d = Math.hypot(x - g.player.x, y - g.player.y);
      if (d > 40 && d < near) [best, near] = [{ x, y }, d];
    }
    return best;
  }
  if (style === "larper" || weak) {
    const awake = g.lures.filter((l) => l.asleep <= 0).map((l) => lure(l.id));
    const d = (p: { x: number; y: number }) => Math.hypot(p.x - g.player.x, p.y - g.player.y);
    if (awake.length) return awake.reduce((a, b) => (d(a) < d(b) ? a : b));
  }
  return objective(g);
}

export function playEvening(o: { style: Style; seed: number; night?: number; left?: number; mode?: Mode; skill?: number }) {
  let s = o.seed + 1;
  const dice = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const g = createGame({ mode: o.mode ?? "daily", night: o.night ?? 1, left: o.left ?? 0, seed: o.seed, hero: "a", plan: planLocally("project") });
  const dt = 1 / 30, skill = o.skill ?? 0.93;
  let mini = 0, mash = 0, key = 0, calls = 0, weak = 0, lost = 0, still = 0, worst = 0, where = "";
  const deepest = { phase: 1 };
  for (let t = 0; t < 1500 && g.phase !== "over" && g.phase !== "send"; t += dt) {
    g.sounds.length = 0;
    if (g.phase === "mini" && (mini += dt) > 11) {
      mini = 0;
      finishChore(g, g.mini!, 0.8);
    }
    if (g.phase === "mom") answerMom(g, false);
    if (g.phase === "call") {
      calls++;
      resolveCall(g, o.style === "honest" || (o.style === "careless" && dice() < 0.6));
    }
    if (g.grab && (mash += dt) > 0.24) {
      mash = 0;
      if (dice() < 0.8) shake(g);
    }
    if (g.duel && !g.grab && (key += dt) > 0.3) {
      key = 0;
      const right = g.duel.keys[g.duel.at];
      pressDuel(g, dice() < skill ? right : right === "up" ? "down" : "up");
    }
    const p = g.player, close = (x: number, y: number, r: number) => Math.hypot(x - p.x, y - p.y) < r;
    const danger = g.pings.some((q) => q.warn <= 0 && close(q.x, q.y + 50, 60 + PINGS[q.tier].size)) || (o.style !== "larper" && weak <= 0 && g.lures.some((l) => l.pulling));
    if (danger && dice() < 0.15) notNow(g);
    weak -= dt;
    if (o.style === "careless" && weak <= -14 && dice() < dt / 9) weak = 6;

    const to = target(g, o.style, weak > 0), here = p.x + p.y;
    let way = { dx: 0, dy: 0 };
    if (to && !g.duel) {
      const chasing = bossPhase(g) === 3 && !g.task;
      way = direction(mapTo(to.x, to.y), p.x, p.y);
      if (!way.dx && !way.dy && (chasing || g.task)) {
        const d = Math.hypot(to.x - p.x, to.y - p.y) || 1;
        way = { dx: (to.x - p.x) / d, dy: (to.y - p.y) / d };
      }
      // Step aside when a shadow grows under your feet.
      const ball = g.balls.find((b) => b.age > 0.2 && close(b.tx, b.ty, 58));
      if (ball && o.style === "honest") way = { dx: -way.dy || 1, dy: way.dx };
      if (atBins(g)) act(g);
      else if (!g.task && o.style !== "larper" && weak <= 0) {
        const s = nearest(g);
        if (nearDesk(g) && !g.duel && to.x > 1700 && to.x < 1850 && to.y < 520) act(g);
        else if (s && s.kind !== "mirror" && Math.hypot(s.x - to.x, s.y - to.y) < 5) act(g);
        else if (s && (s.kind === "helper" || s.kind === "breaker") && !(nearDesk(g) && bossPhase(g) < 3)) act(g);
      }
    }
    update(g, dt, { ...way, act: false });
    deepest.phase = Math.max(deepest.phase, bossPhase(g));
    worst = Math.max(worst, g.boss.hp);
    // Not moving, although it wants to: that would be a hole in the map.
    if (g.phase === "play" && (way.dx || way.dy) && !g.trance && !g.grab && p.stun <= 0 && Math.abs(p.x + p.y - here) < 0.02) still += dt;
    else still = 0;
    if (still > lost) [lost, where] = [still, `${Math.round(p.x)},${Math.round(p.y)} to ${Math.round(to?.x ?? 0)},${Math.round(to?.y ?? 0)}`];
  }
  return {
    game: g, win: beaten(g), calls, seconds: g.elapsed, lost, where, phase: deepest.phase, points: score(g), hp: g.boss.hp, larps: g.larps.length, damage: g.damage,
  };
}
