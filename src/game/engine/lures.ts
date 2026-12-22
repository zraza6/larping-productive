/** Objects that wake up when you come close, and pull. */

import { LURES } from "../content";
import { launch } from "./boss";
import { addFeels, confetti, float, show, sound, stamp } from "./effects";
import { roomAt } from "../world";
import type { Game } from "./state";

const WAKE = 230;
export const PULL = 185;
const CATCH = 36;
const TRANCE = 2.7;

export const lure = (id: string) => LURES.find((l) => l.id === id)!;

const OUTSIDE = /^(Garden|Driveway|Sidewalk|Front yard|)$/;
/** Nothing calls you through a wall. */
function together(a: { x: number; y: number }, b: { x: number; y: number }) {
  const one = roomAt(a.x, a.y), two = roomAt(b.x, b.y);
  return one === two || (OUTSIDE.test(one) && OUTSIDE.test(two));
}

/** Pulls the player and returns true when something is dragging them. */
export function runLures(g: Game, dt: number) {
  const p = g.player;
  if (g.trance) {
    const t = g.trance;
    t.left -= dt;
    g.vibes += Math.round(dt * 420);
    if (Math.random() < dt * 9) confetti(g, p.x, p.y - 120, 5);
    if (t.left <= 0) {
      const l = g.lures.find((x) => x.id === t.id)!;
      l.asleep = 18;
      l.awake = 0;
      g.trance = null;
      p.boost = Math.max(p.boost, 1.2);
    }
    return;
  }
  for (const l of g.lures) {
    const at = lure(l.id), d = Math.hypot(at.x - p.x, at.y - p.y);
    l.asleep = Math.max(0, l.asleep - dt);
    const near = l.asleep <= 0 && d < WAKE && together(p, at) && !g.duel && g.phase === "play";
    l.awake = Math.max(0, Math.min(1, l.awake + (near ? dt * 2.2 : -dt * 1.6)));
    if (near && !l.spoke) {
      l.spoke = true;
      sound(g, at.voice);
    }
    if (!near && d > WAKE + 120) l.spoke = false;
    l.pulling = near && l.awake > 0.75 && d < PULL && p.stun <= 0;
    if (!l.pulling) continue;
    // Stronger up close. You can always outrun it, if you decide to.
    const force = (g.task ? 0.75 : 1) * (55 + (1 - d / PULL) * 90);
    p.x += ((at.x - p.x) / (d || 1)) * Math.min(d, force * dt);
    p.y += ((at.y - p.y) / (d || 1)) * Math.min(d, force * dt);
    if (d < CATCH) fall(g, l.id);
    if (g.trance) return;
  }
}

function fall(g: Game, id: (typeof LURES)[number]["id"]) {
  const at = lure(id);
  g.trance = { id, left: TRANCE };
  g.larps.push(at.excuse);
  g.vibes += 500;
  if (g.mode !== "chill") g.time += 12;
  addFeels(g, 34);
  g.grab = null;
  g.streak = 0;
  stamp(g, false, at.excuse);
  confetti(g, g.player.x, g.player.y - 100, 40);
  float(g, "So productive!", true);
  show(g, "shock", g.player.x, g.player.y, 3, 480, 0.8, "#FFD98A", true);
  launch(g, at.x, at.y - 80, "fx-star", -1, 0.7);
}

/** "Not now" makes them dizzy. */
export function dazeLures(g: Game, radius: number): number {
  let n = 0;
  for (const l of g.lures) {
    const at = lure(l.id);
    if (l.awake > 0.2 && Math.hypot(at.x - g.player.x, at.y - g.player.y) < radius + 40) {
      l.asleep = 11;
      l.awake = 0;
      n++;
    }
  }
  return n;
}
