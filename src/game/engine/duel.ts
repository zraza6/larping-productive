/** Working at the desk: a dance of arrows. Every right key is a keystroke, every full line is a hit. */

import { strike, throwOut } from "./boss";
import { addFeels, burst, float, pose, sound, stamp } from "./effects";
import { nearDesk } from "./movement";
import { checkChallenges } from "./progress";
import { CHASE_HP, stepName, type Dir, type Duel, type Game } from "./state";

/** He lets you work for three steps. Then he has had enough. */
const ROUNDS = 3;
const DIRS: Dir[] = ["up", "down", "left", "right"];

function line(g: Game): Duel {
  const length = Math.min(8, 5 + Math.floor(g.streak / 2) + Math.floor((g.night - 1) / 2));
  const keys: Dir[] = [];
  while (keys.length < length) {
    const k = DIRS[Math.floor(Math.random() * 4)];
    if (k !== keys[keys.length - 1] || Math.random() < 0.3) keys.push(k);
  }
  const limit = g.mode === "chill" ? 6 : Math.max(1.3, 2.7 - g.streak * 0.16 - (g.night - 1) * 0.1);
  // The costume makes real work clumsier.
  return { keys, at: 0, left: limit + 0.8, limit: limit * (g.feels > 60 ? 0.8 : 1), flawless: true };
}

export const canDuel = (g: Game) => nearDesk(g) && !g.task && !g.catOnDesk && g.power <= 0 && g.blocked <= 0 && g.boss.hp > CHASE_HP && !g.trance;

export function startDuel(g: Game) {
  if (g.duel || !canDuel(g)) return;
  g.duel = line(g);
  g.player.dir = "up";
  sound(g, "click");
}

export function stopDuel(g: Game) {
  g.duel = null;
  g.streak = 0;
}

function miss(g: Game) {
  const d = g.duel!;
  d.flawless = false;
  d.at = Math.max(0, d.at - 1);
  d.left = d.limit;
  g.streak = 0;
  g.shake = Math.max(g.shake, 0.16);
  sound(g, "bad");
}

export function pressDuel(g: Game, dir: Dir) {
  const d = g.duel;
  if (!d || g.phase !== "play" || g.grab || g.player.stun > 0) return;
  if (d.keys[d.at] !== dir) return miss(g);
  d.at++;
  d.left = d.limit;
  g.typed++;
  pose(g, `type${g.typed % 2}`, 0.3);
  sound(g, "click");
  burst(g, g.player.x, g.player.y - 95, 3, ["#FAF4E6", "#E8C547"], 150);
  if (d.at < d.keys.length) return;
  sound(g, "type-line");
  const perfect = d.flawless;
  g.streak = perfect ? g.streak + 1 : 0;
  g.stats.combo = Math.max(g.stats.combo, g.streak);
  const damage = perfect && g.streak % 3 === 0 ? 2 : 1, step = stepName(g);
  g.steps++;
  g.rounds++;
  addFeels(g, -14);
  stamp(g, true, step);
  float(g, perfect ? (g.streak >= 2 ? `FLAWLESS ×${g.streak}` : "FLAWLESS") : "Step done", true);
  strike(g, damage);
  checkChallenges(g);
  const next = g.boss.hp - g.flyers.reduce((a, f) => a + Math.max(0, f.damage), 0);
  g.duel = next > CHASE_HP ? line(g) : null;
  if (g.duel && g.rounds >= ROUNDS) throwOut(g);
}

export function runDuel(g: Game, dt: number) {
  const d = g.duel;
  if (!d) return;
  if (!canDuel(g) || g.grab) return stopDuel(g);
  if (g.player.stun > 0) return;
  d.left -= dt;
  if (d.left <= 0) miss(g);
}
