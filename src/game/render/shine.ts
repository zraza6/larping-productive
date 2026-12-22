/** Polished floors and a street after rain, seen from above: everything that stands on them stands there twice. */

import { NOTES } from "../content";
import { lure, type Game } from "../engine";
import { LIGHTS, up } from "../world";
import { bossHeight, bossName } from "./actors";
import { RECTS, type Art, type Ctx } from "./art";

/** Boxes that shine, and how much. */
const FLOORS: [number, number, number, number, number][] = [[878, 345, 1290, 622, 0.2], [1290, 552, 1640, 1056, 0.22], [1306, 380, 1624, 545, 0.3], [1642, 380, 2046, 622, 0.2], [878, 796, 1290, 1056, 0.18], [1640, 846, 2046, 1056, 0.26], [0, 1424, 2720, 1530, 0.34],
  ...([[211, 202, 586, 310], [598, 202, 1003, 310], [1015, 202, 1389, 310], [211, 422, 1389, 493], [842, 493, 1003, 750], [211, 613, 586, 750], [1015, 613, 1389, 750]] as const).map(([a, b, c, d]): [number, number, number, number, number] => [up(a, b).x, up(a, b).y, up(c, d).x, up(c, d).y, 0.18])];
const PUDDLES: [number, number, number, number][] = [[2330, 1210, 90, 34], [2250, 1330, 60, 18], [300, 1385, 120, 16], [980, 1392, 90, 14], [1750, 1386, 140, 16], [2350, 640, 70, 30]];

export function shine(c: Ctx, art: Art, g: Game) {
  const p = g.player, b = g.boss, late = Math.max(0, Math.min(1, (g.time - 12) / 170));
  const under = (x: number, y: number) => FLOORS.find(([x1, y1, x2, y2]) => x >= x1 && x <= x2 && y >= y1 && y <= y2);
  /** A sprite, upside down, cut off where the shiny floor ends. */
  const twice = (name: string, x: number, y: number, h: number, flip = false) => {
    const f = under(x, y), r = RECTS[name];
    if (!f || !r) return;
    const w = (r[2] * h) / r[3];
    c.save();
    c.beginPath();
    c.rect(f[0], f[1], f[2] - f[0], f[3] - f[1]);
    c.clip();
    c.globalAlpha = f[4];
    c.translate(x + Math.sin(g.elapsed * 1.3 + x) * 0.8, y + 2);
    c.scale(flip ? -1 : 1, -0.72);
    c.drawImage(art.atlas, r[0], r[1], r[2], r[3], -w / 2, -h, w, h);
    c.restore();
  };
  // Lamps leave long streaks on the floor.
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const l of LIGHTS) {
    const f = under(l.x, l.y + 130);
    if (!f || g.power > 0) continue;
    const y = l.y + 150, k = (l.kind === "tv" ? 0.6 + Math.sin(g.elapsed * 7) * 0.25 : 1) * l.power * (0.05 + late * 0.2), grad = c.createRadialGradient(0, 0, 0, 0, 0, 60);
    grad.addColorStop(0, `rgba(255,214,150,${k})`);
    grad.addColorStop(1, "rgba(255,190,110,0)");
    c.save();
    c.beginPath();
    c.rect(f[0], f[1], f[2] - f[0], f[3] - f[1]);
    c.clip();
    c.translate(l.x, y);
    c.scale(0.42, 1.5);
    c.fillStyle = grad;
    c.fillRect(-60, -60, 120, 120);
    c.restore();
  }
  // Puddles hold a piece of the evening sky.
  for (const [x, y, rx, ry] of PUDDLES) {
    const grad = c.createLinearGradient(0, y - ry, 0, y + ry), glint = 0.13 + Math.sin(g.elapsed * 1.4 + x) * 0.03;
    grad.addColorStop(0, `rgba(255,${Math.round(190 - late * 50)},${Math.round(130 + late * 30)},${glint + 0.08})`);
    grad.addColorStop(1, `rgba(250,236,214,${glint * 0.6})`);
    c.fillStyle = grad;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  if (b.hp > 0 && b.drop <= 0) twice(bossName(g), b.x, b.y, bossHeight(g), b.facing < 0 && bossName(g).startsWith("boss-run"));
  for (const l of g.lures) twice(`${l.id}${l.awake > 0.35 ? 1 : 0}`, lure(l.id).bx, lure(l.id).by, lure(l.id).size * 0.92);
  twice(g.cat.moving ? "cat1" : "cat0", g.cat.x, g.cat.y, 62, g.cat.facing < 0);
  NOTES.forEach((n, i) => !g.notes[i] && twice("note", n.x, n.y, 24));
  for (const v of g.cars) twice(v.sprite, v.x, 1521, 120);
  if (g.van) twice("car-ice", g.van.x, 1521, 170);
  if (g.truck) twice("car-truck", g.truck.x, 1521, 176);
  // You.
  const f = under(p.x, p.y);
  if (!f) return;
  const cw = art.hero.width / 4, ch = art.hero.height / 3, row = p.dir === "down" ? 0 : p.dir === "side" ? 1 : 2, col = p.walking ? [1, 2, 3, 2][Math.floor(p.step) % 4] : 0;
  c.save();
  c.beginPath();
  c.rect(f[0], f[1], f[2] - f[0], f[3] - f[1]);
  c.clip();
  c.globalAlpha = f[4] * 1.15;
  c.translate(p.x, p.y - 2);
  c.scale(p.dir === "side" && p.facing < 0 ? -1 : 1, -0.72);
  c.drawImage(art.hero, col * cw, row * ch, cw, ch, -(126 * cw) / ch / 2, -120, (126 * cw) / ch, 126);
  c.restore();
}
