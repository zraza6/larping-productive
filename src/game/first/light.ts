/** One small picture of the whole property that says how bright every spot on the floor is, and another one that says how shiny. */

import { lure, stations, type Game } from "../engine";
import type { Ctx } from "../render/art";
import { ALL_H, H, LIGHTS, UP, W, up } from "../world";

const SCALE = 8;

export function lightMap() {
  const canvas = document.createElement("canvas");
  canvas.width = W / SCALE;
  canvas.height = Math.ceil(ALL_H / SCALE);
  const c = canvas.getContext("2d")!;
  const glow = (x: number, y: number, r: number, color: string, a: number) => {
    if (a < 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${Math.min(1, a)})`);
    g.addColorStop(0.5, `rgba(${color},${Math.min(1, a) * 0.42})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  return {
    canvas,
    paint(g: Game, yaw: number) {
      const late = Math.max(0, Math.min(1, (g.time - 12) / 170)), out = g.power > 0, mix = (a: number, b: number) => Math.round(a + (b - a) * late);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = out ? "rgb(20,14,18)" : `rgb(${mix(182, 72)},${mix(172, 58)},${mix(158, 72)})`;
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.setTransform(1 / SCALE, 0, 0, 1 / SCALE, 0, 0);
      c.globalCompositeOperation = "lighter";
      for (const l of LIGHTS) {
        if (out && l.kind !== "ember") continue;
        const t = g.elapsed, flick = l.kind === "tv" ? 0.7 + Math.sin(t * 7) * 0.16 + Math.sin(t * 17) * 0.12 : l.kind === "ember" ? 0.8 + Math.sin(t * 11) * 0.15 : 1;
        glow(l.x, l.y + 30, l.r * 1.1, l.kind === "tv" ? "190,180,150" : l.kind === "ember" ? "255,110,40" : "255,206,150", l.power * flick * (0.04 + late * 0.46));
      }
      // The evening sun, and later the moon, falls in through the west windows.
      for (const y of [505, 870]) glow(1010, y, 190, late < 0.5 ? "255,170,80" : "190,170,190", out ? 0.05 : 0.34 * Math.abs(1 - late * 1.5) + 0.05);
      const p = g.player;
      if (out) {
        // A flashlight that points where you look.
        for (const [w, a] of [[0.56, 0.18], [0.46, 0.24], [0.36, 0.3], [0.24, 0.36]]) {
          c.save();
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.arc(p.x, p.y, 700, yaw - w, yaw + w);
          c.closePath();
          c.clip();
          glow(p.x, p.y, 700, "255,238,200", a);
          c.restore();
        }
        glow(p.x, p.y, 130, "255,220,170", 0.4);
      } else glow(p.x, p.y, 210, "255,214,160", 0.2 * late);
      glow(g.boss.x, g.boss.y, 230, "255,110,84", 0.06 + late * 0.12);
      for (const s of stations(g)) if (s.kind !== "mirror") glow(s.x, s.y, 130, "150,220,110", 0.07);
      for (const l of g.lures) if (l.awake > 0.05) glow(lure(l.id).bx, lure(l.id).by, 240, "255,70,46", 0.34 * l.awake);
      for (const v of [g.van, g.truck, ...g.cars]) if (v) glow(v.x + 260, 1470, 280, "255,230,180", 0.7 * late + 0.1);
      for (const s of g.shows) glow(s.x, s.y, s.size * 0.8, s.name === "blast" || s.name === "hit" ? "255,200,90" : "220,220,200", 0.16 * (1 - s.age / s.life));
    },
  };
}

/** Polished wood, wet tiles, and a street after rain. */
export function shineMap(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W / 4;
  canvas.height = Math.ceil(H / 4);
  const c = canvas.getContext("2d") as Ctx;
  c.scale(1 / 4, 1 / 4);
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);
  const area = (x1: number, y1: number, x2: number, y2: number, k: number) => {
    c.fillStyle = `rgb(${k},${k},${k})`;
    c.fillRect(x1, y1, x2 - x1, y2 - y1);
  };
  area(878, 340, 2050, 1056, 118);
  area(1306, 340, 1624, 545, 172);
  area(1640, 800, 2046, 1056, 150);
  area(2062, 410, 2612, 1042, 48);
  area(0, 1345, W, 1424, 26);
  area(0, 1426, W, H, 150);
  // Rugs do not shine.
  for (const [x, y, rx, ry] of [[1090, 942, 152, 92]]) {
    c.fillStyle = "#000";
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  area(908, 385, 1112, 515, 0);
  area(1880, 445, 2024, 532, 0);
  // Puddles.
  for (const [x, y, rx, ry] of [[1465, 1250, 34, 60], [2330, 1210, 90, 40], [2250, 1330, 60, 22], [2420, 1130, 46, 26], [300, 1385, 120, 18], [980, 1392, 90, 16], [1750, 1386, 140, 18], [2350, 640, 70, 36]]) {
    const g = c.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, "rgb(235,235,235)");
    g.addColorStop(0.75, "rgb(190,190,190)");
    g.addColorStop(1, "rgba(120,120,120,0)");
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    c.translate(-x, -y);
    c.fillStyle = g;
    c.fillRect(x - rx, y - rx, rx * 2, rx * 2);
    c.restore();
  }
  return canvas;
}

/** Upstairs it is all polished boards, apart from the rugs. */
export function shineUpstairs(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = UP.w / 4;
  canvas.height = UP.h / 4;
  const c = canvas.getContext("2d") as Ctx;
  c.fillStyle = "rgb(118,118,118)";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = "#000";
  for (const [a, b, d, e] of [[338, 236, 498, 296], [612, 233, 860, 338], [665, 431, 936, 482], [592, 762, 1010, 812]]) c.fillRect((up(a, b).x - UP.x) / 4, (up(a, b).y - UP.y) / 4, ((d - a) * 1.496) / 4, ((e - b) * 1.496) / 4);
  for (const [u, v, rx, ry] of [[352, 687, 78, 47], [1284, 267, 50, 29]]) {
    c.beginPath();
    c.ellipse((up(u, v).x - UP.x) / 4, (up(u, v).y - UP.y) / 4, (rx * 1.496) / 4, (ry * 1.496) / 4, 0.12, 0, Math.PI * 2);
    c.fill();
  }
  return canvas;
}
