/** Chores done by walking around: mowing, vacuuming, the dog, the trash. */

import { LAWN } from "../world";
import { burst, sound } from "./effects";
import { collide } from "./movement";
import { finishChore } from "./progress";
import { LAWN_CELL, LAWN_COLS, LAWN_ROWS, type Game } from "./state";

export const DOG_STOPS = [{ x: 700, y: 1385 }, { x: 1300, y: 1385 }];
/** Enough lawn to enjoy it, not enough to hate it. */
export const MOW_SHARE = 0.42;

export function runTask(g: Game, dt: number) {
  const p = g.player, t = g.task;
  if (!t || g.trance) return;
  if (t.id === "mow") {
    const mx = p.x + (p.dir === "side" ? p.facing * 52 : 0), my = p.y + (p.dir === "down" ? 40 : p.dir === "up" ? -46 : 0);
    const cx = Math.floor((mx - LAWN.x) / LAWN_CELL), cy = Math.floor((my - LAWN.y) / LAWN_CELL);
    let cut = 0;
    for (let i = Math.max(0, cx - 3); i <= Math.min(LAWN_COLS - 1, cx + 3); i++) {
      for (let j = Math.max(0, cy - 3); j <= Math.min(LAWN_ROWS - 1, cy + 3); j++) {
        const d = Math.hypot(LAWN.x + (i + 0.5) * LAWN_CELL - mx, LAWN.y + (j + 0.5) * LAWN_CELL - my);
        if (d >= 58 || g.mowed[j * LAWN_COLS + i]) continue;
        g.mowed[j * LAWN_COLS + i] = 1;
        g.mowedCount++;
        cut++;
      }
    }
    if (p.walking) g.mowTrail.push({ x: mx, y: my });
    if (cut) burst(g, mx, my, 3, ["#6E8B3A", "#A5B356", "#4F6A2B"], 170);
    if (g.mowedCount / g.mowed.length > MOW_SHARE) {
      g.task = null;
      finishChore(g, "mow", 1);
    }
  } else if (t.id === "vacuum") {
    const before = t.bunnies.length;
    t.bunnies = t.bunnies.filter((b) => {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      // They run, but not very well.
      if (d < 130) {
        b.x += ((b.x - p.x) / (d || 1)) * 90 * dt;
        b.y += ((b.y - p.y) / (d || 1)) * 90 * dt;
        collide(b, 14);
      }
      return d > 54;
    });
    if (t.bunnies.length < before) {
      sound(g, "ping");
      burst(g, p.x, p.y - 10, 8, ["#B9AFA0", "#E2D9C8"], 140);
    }
    if (!t.bunnies.length) {
      g.task = null;
      finishChore(g, "vacuum", 1);
    }
  } else if (t.id === "dog") {
    const d = Math.hypot(p.x - g.dog.x, p.y - g.dog.y);
    g.dog.moving = d > 82;
    if (d > 78) {
      const v = Math.min(360, d * 2.6);
      g.dog.x += ((p.x - g.dog.x) / d) * v * dt;
      g.dog.y += ((p.y - g.dog.y) / d) * v * dt;
      g.dog.facing = Math.sign(p.x - g.dog.x) || 1;
    }
    const s = DOG_STOPS[t.stop];
    if (Math.hypot(p.x - s.x, p.y - s.y) >= 78) return;
    t.stop++;
    sound(g, "bark");
    burst(g, s.x, s.y - 20, 6, ["#fff"], 150, "heart");
    if (t.stop >= DOG_STOPS.length) {
      g.task = null;
      finishChore(g, "dog", 1);
    }
  }
}
