/** One small picture of the whole property that says how bright every spot is. Lamps throw real shadows behind the walls. */

import { lure, stations, type Game } from "../engine";
import { ALL_H, UP, W, up, upstairs } from "../world";
import { WALLS } from "./house";
import { LOFT_LAMPS, LOFT_WALLS } from "./upstairs";

const SCALE = 8;
type Lamp = { x: number; y: number; r: number; power: number; color: string };
const WARM = "255,176,96", GOLD = "255,200,130", COOL = "168,204,255";
const LAMPS: Lamp[] = [
  // Ceilings
  { x: 1090, y: 520, r: 300, power: 0.7, color: GOLD }, { x: 1465, y: 480, r: 250, power: 0.86, color: "230,244,255" }, { x: 1880, y: 560, r: 320, power: 0.72, color: WARM }, { x: 1090, y: 930, r: 300, power: 0.72, color: WARM },
  { x: 1465, y: 760, r: 320, power: 0.8, color: GOLD }, { x: 1840, y: 984, r: 310, power: 0.84, color: GOLD }, { x: 2220, y: 640, r: 380, power: 0.8, color: COOL }, { x: 2480, y: 640, r: 380, power: 0.74, color: COOL },
  // Tables, corners, the television, the computer
  { x: 1077, y: 402, r: 210, power: 0.42, color: WARM }, { x: 924, y: 862, r: 250, power: 0.42, color: WARM }, { x: 984, y: 1000, r: 190, power: 0.36, color: WARM }, { x: 1762, y: 420, r: 200, power: 0.45, color: WARM }, { x: 1812, y: 430, r: 190, power: 0.36, color: "150,225,200" },
  // Outside: the porch, the drive, street lamps, embers
  { x: 1465, y: 1140, r: 340, power: 0.56, color: WARM }, { x: 2340, y: 1110, r: 280, power: 0.5, color: COOL }, { x: 562, y: 440, r: 170, power: 0.6, color: "255,120,50" },
  ...[300, 1120, 1940, 2690].map((x) => ({ x, y: 1364, r: 460, power: 0.56, color: "255,190,120" })), ...[710, 1530, 2350].map((x) => ({ x, y: 1580, r: 460, power: 0.46, color: "255,190,120" })),
  // Upstairs
  ...LOFT_LAMPS.map((l) => ({ ...l, r: 310, power: 0.76, color: GOLD })), { ...up(975, 222), r: 180, power: 0.7, color: WARM }, { ...up(350, 640), r: 200, power: 0.75, color: WARM }, { ...up(418, 232), r: 190, power: 0.5, color: "150,190,255" }, { ...up(314, 436), r: 200, power: 0.6, color: WARM }, { ...up(1285, 436), r: 200, power: 0.6, color: WARM },
];
const TV: Lamp = { x: 1092, y: 850, r: 250, power: 0.6, color: "150,196,255" };
const INSIDE = [[868, 312, 2054, 1078], [2062, 380, 2624, 1036], [UP.x + 14, UP.y + 40, UP.x + UP.w - 14, up(0, 756).y]];

/** The pool of light of one lamp, with a shadow behind every wall. */
function pool(l: Lamp): HTMLCanvasElement {
  const canvas = document.createElement("canvas"), n = Math.ceil((l.r * 2) / SCALE);
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d")!;
  c.scale(1 / SCALE, 1 / SCALE);
  c.translate(l.r - l.x, l.r - l.y);
  const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
  for (const [at, a] of [[0, 1], [0.22, 0.86], [0.5, 0.46], [0.78, 0.13], [1, 0]]) g.addColorStop(at, `rgba(${l.color},${a * l.power})`);
  c.fillStyle = g;
  c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  for (const { x1, y1, x2, y2 } of upstairs(l) ? LOFT_WALLS : WALLS) {
    if (x2 < l.x - l.r || x1 > l.x + l.r || y2 < l.y - l.r || y1 > l.y + l.r || (l.x > x1 && l.x < x2 && l.y > y1 && l.y < y2)) continue;
    const corner = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], away = ([x, y]: number[]) => [l.x + (x - l.x) * 30, l.y + (y - l.y) * 30];
    corner.forEach((a, i) => {
      const b = corner[(i + 1) % 4], a2 = away(a), b2 = away(b);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.lineTo(b2[0], b2[1]);
      c.lineTo(a2[0], a2[1]);
      c.fill();
    });
  }
  return canvas;
}

export function lightMap() {
  const canvas = document.createElement("canvas");
  canvas.width = W / SCALE;
  canvas.height = Math.ceil(ALL_H / SCALE);
  const c = canvas.getContext("2d")!, pools = LAMPS.map((l) => [l, pool(l)] as const), tv = pool(TV);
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
      const late = Math.max(0, Math.min(1, (g.time - 12) / 170)), out = g.power > 0, mix = (a: number, b: number) => Math.round(a + (b - a) * late), high = upstairs(g.player), t = g.elapsed;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      c.fillStyle = `rgb(${mix(150, 46)},${mix(108, 62)},${mix(96, 92)})`;
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.setTransform(1 / SCALE, 0, 0, 1 / SCALE, 0, 0);
      c.fillStyle = out ? "rgb(9,10,16)" : `rgb(${mix(74, 40)},${mix(62, 41)},${mix(66, 54)})`;
      for (const [x1, y1, x2, y2] of INSIDE) c.fillRect(x1, y1, x2 - x1, y2 - y1);
      c.globalCompositeOperation = "lighter";
      pools.forEach(([l, picture], i) => {
        if (upstairs(l) !== high || (out && i !== 15)) return;
        // Every lamp has its own small nervousness.
        c.globalAlpha = (l.y > 1100 && !high ? 0.25 + 0.75 * late : 0.72 + 0.28 * late) * (0.985 + Math.sin(t * (2 + (i % 5)) + i) * 0.015);
        c.drawImage(picture, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      });
      if (!out && !high) {
        c.globalAlpha = 0.7 + Math.sin(t * 7) * 0.16 + Math.sin(t * 17) * 0.12;
        c.drawImage(tv, TV.x - TV.r, TV.y - TV.r, TV.r * 2, TV.r * 2);
      }
      c.globalAlpha = 1;
      // The evening sun, and later the moon, falls in through the west windows.
      for (const y of [505, 870]) glow(1000, y, 170, late < 0.5 ? "255,140,60" : "120,150,220", out ? 0.06 : 0.5 * Math.abs(1 - late * 1.5) + 0.06);
      const p = g.player;
      if (out) {
        // A flashlight that points where you look.
        for (const [w, a] of [[0.5, 0.2], [0.4, 0.26], [0.3, 0.3], [0.2, 0.36]]) {
          c.save();
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.arc(p.x, p.y, 760, yaw - w, yaw + w);
          c.closePath();
          c.clip();
          glow(p.x, p.y, 760, "255,240,210", a);
          c.restore();
        }
        glow(p.x, p.y, 120, "255,220,170", 0.32);
      } else glow(p.x, p.y, 170, "255,214,160", 0.1);
      if (!high) glow(g.boss.x, g.boss.y, 210, "255,70,50", 0.12 + late * 0.1);
      for (const s of stations(g)) if (s.kind !== "mirror" && upstairs(s) === high) glow(s.x, s.y, 120, "120,230,90", 0.12);
      for (const l of g.lures) if (l.awake > 0.05) glow(lure(l.id).bx, lure(l.id).by, 250, "255,40,24", 0.62 * l.awake);
      for (const v of [g.van, g.truck, ...g.cars]) if (v) glow(v.x + 260, 1480, 300, "255,236,200", 0.6 * late + 0.14);
      for (const s of g.shows) glow(s.x, s.y, s.size * 0.8, s.name === "blast" || s.name === "hit" ? "255,190,80" : "220,220,200", 0.22 * (1 - s.age / s.life));
    },
  };
}
