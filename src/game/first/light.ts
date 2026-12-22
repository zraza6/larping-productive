/** One small picture of the whole property that says how bright every spot is. Lamps throw real shadows behind the walls. */

import { daylight, lure, nightfall, skyTime, stations, type Game } from "../engine";
import { ALL_H, UP, W, up, upstairs } from "../world";
import { WALLS } from "./house";
import { LOFT_LAMPS, LOFT_WALLS } from "./upstairs";

const SCALE = 8;
type Lamp = { x: number; y: number; r: number; power: number; color: string };
const WARM = "255,176,96", GOLD = "255,200,130", COOL = "168,204,255";
const EMBER = 171;
const LAMPS: Lamp[] = [
  // Ceilings
  { x: 1090, y: 520, r: 300, power: 0.7, color: GOLD }, { x: 1465, y: 480, r: 250, power: 0.86, color: "230,244,255" }, { x: 1880, y: 560, r: 320, power: 0.72, color: WARM }, { x: 1090, y: 930, r: 300, power: 0.72, color: WARM },
  { x: 1465, y: 760, r: 320, power: 0.8, color: GOLD }, { x: 1840, y: 984, r: 310, power: 0.84, color: GOLD }, { x: 2220, y: 640, r: 380, power: 0.8, color: COOL }, { x: 2480, y: 640, r: 380, power: 0.74, color: COOL },
  // Tables, corners, the television, the computer
  { x: 1077, y: 402, r: 210, power: 0.42, color: WARM }, { x: 924, y: 862, r: 250, power: 0.42, color: WARM }, { x: 984, y: 1000, r: 190, power: 0.36, color: WARM }, { x: 1762, y: 420, r: 200, power: 0.45, color: WARM }, { x: 1812, y: 430, r: 190, power: 0.36, color: "150,225,200" },
  // Outside: the porch, the drive, street lamps, embers
  { x: 1465, y: 1140, r: 340, power: 0.56, color: WARM }, { x: 2340, y: 1110, r: 280, power: 0.5, color: COOL }, { x: 562, y: 440, r: EMBER, power: 0.6, color: "255,120,50" },
  ...[300, 1120, 1940, 2690].map((x) => ({ x, y: 1364, r: 460, power: 0.56, color: "255,190,120" })), ...[710, 1530, 2350].map((x) => ({ x, y: 1690, r: 460, power: 0.46, color: "255,190,120" })),
  // Upstairs
  ...LOFT_LAMPS.map((l) => ({ ...l, r: 310, power: 0.76, color: GOLD })), { ...up(975, 222), r: 180, power: 0.7, color: WARM }, { ...up(350, 640), r: 200, power: 0.75, color: WARM }, { ...up(418, 232), r: 190, power: 0.5, color: "150,190,255" }, { ...up(314, 436), r: 200, power: 0.6, color: WARM }, { ...up(1285, 436), r: 200, power: 0.6, color: WARM },
];
const INSIDE = [[868, 312, 2054, 1078], [2062, 380, 2624, 1036], [UP.x + 14, UP.y + 40, UP.x + UP.w - 14, up(0, 756).y]];

const COLS = W / SCALE, ROWS = Math.ceil(ALL_H / SCALE);

/** Adds the pool of light of one lamp, with a shadow behind every wall. In fine numbers: 256 steps would show as stripes on a wall. */
function shineOn(sum: Float32Array, l: Lamp) {
  const x0 = Math.floor((l.x - l.r) / SCALE), y0 = Math.floor((l.y - l.r) / SCALE), n = Math.ceil((l.r * 2) / SCALE) + 1;
  // A lamp is not a point: five of them close together give a shadow a soft edge.
  const soft = new Float32Array(n * n), spots = [[0, 0], [15, 6], [-15, -6], [-6, 15], [6, -15]];
  for (const [ox, oy] of spots) {
    const seen = shadowOf({ ...l, x: l.x + ox, y: l.y + oy }, x0, y0, n);
    for (let i = 0; i < soft.length; i++) soft[i] += seen[i * 4] / (255 * spots.length);
  }
  const color = l.color.split(",").map((v) => Number(v) / 255);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i, y = y0 + j, d = Math.hypot((x + 0.5) * SCALE - l.x, (y + 0.5) * SCALE - l.y) / l.r;
    if (d >= 1 || x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
    const s = 1 - d * d, k = l.power * s * s * (1 - d * 0.45) * soft[j * n + i];
    for (let q = 0; q < 3; q++) sum[(y * COLS + x) * 4 + q] += color[q] * k;
  }
}

/** White where one lamp shines, black behind the walls. */
function shadowOf(l: Lamp, x0: number, y0: number, n: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.scale(1 / SCALE, 1 / SCALE);
  c.translate(-x0 * SCALE, -y0 * SCALE);
  c.fillStyle = "#fff";
  c.fillRect(x0 * SCALE, y0 * SCALE, n * SCALE, n * SCALE);
  c.fillStyle = "#000";
  for (const { x1, y1, x2, y2 } of upstairs(l) ? LOFT_WALLS : WALLS) {
    if (x2 < l.x - l.r || x1 > l.x + l.r || y2 < l.y - l.r || y1 > l.y + l.r || (l.x > x1 && l.x < x2 && l.y > y1 && l.y < y2)) continue;
    const corner = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]], away = ([x, y]: number[]) => [l.x + (x - l.x) * 30, l.y + (y - l.y) * 30];
    corner.forEach((p, i) => {
      const q = corner[(i + 1) % 4], p2 = away(p), q2 = away(q);
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(q2[0], q2[1]);
      c.lineTo(p2[0], p2[1]);
      c.fill();
    });
  }
  return c.getImageData(0, 0, n, n).data;
}

/** All the lamps together. They hardly ever change, so they are only added up again when the evening gets darker. */
export function lampMap() {
  const inside = new Float32Array(COLS * ROWS * 4), outside = new Float32Array(COLS * ROWS * 4), ember = new Float32Array(COLS * ROWS * 4), all = new Float32Array(COLS * ROWS * 4);
  for (const l of LAMPS) shineOn(l.r === EMBER ? ember : l.y > 1100 && !upstairs(l) ? outside : inside, l);
  let last = -1;
  return {
    w: COLS, h: ROWS, all,
    /** Returns true when the picture changed. */
    mix(g: Game) {
      const late = nightfall(skyTime(g)), day = daylight(skyTime(g)), now = g.power > 0 ? -2 : Math.round(late * 60) + Math.round(day * 60) * 100;
      if (now === last) return false;
      last = now;
      const a = now < 0 ? 0 : (0.72 + 0.28 * late) * (1 - day * 0.6), b = now < 0 ? 0 : (0.25 + 0.75 * late) * (1 - day);
      for (let i = 0; i < all.length; i++) all[i] = inside[i] * a + outside[i] * b + ember[i];
      return true;
    },
  };
}

export function lightMap() {
  const canvas = document.createElement("canvas");
  canvas.width = COLS;
  canvas.height = ROWS;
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
      const late = nightfall(skyTime(g)), day = daylight(skyTime(g)), out = g.power > 0, mix = (a: number, b: number, noon: number) => Math.round((a + (b - a) * late) * (1 - day) + noon * day), high = upstairs(g.player), t = g.elapsed;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      c.fillStyle = `rgb(${mix(150, 38, 134)},${mix(108, 52, 144)},${mix(96, 84, 158)})`;
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.setTransform(1 / SCALE, 0, 0, 1 / SCALE, 0, 0);
      c.fillStyle = out ? `rgb(${mix(40, 9, 96)},${mix(32, 10, 98)},${mix(34, 16, 104)})` : `rgb(${mix(74, 38, 112)},${mix(62, 39, 108)},${mix(66, 52, 106)})`;
      for (const [x1, y1, x2, y2] of INSIDE) c.fillRect(x1, y1, x2 - x1, y2 - y1);
      c.globalCompositeOperation = "lighter";
      if (!out && !high) glow(1092, 862, 210, "150,196,255", 0.26 + Math.sin(t * 7) * 0.07 + Math.sin(t * 17) * 0.05);
      // The evening sun, and later the moon, falls in through the west windows.
      for (const y of [505, 870]) glow(1000, y, 170, day > 0.5 ? "255,236,200" : late < 0.5 ? "255,140,60" : "120,150,220", 0.5 * Math.abs(1 - late * 1.5) + 0.06);
      const p = g.player;
      if (g.torchOn) {
        // Your flashlight points where you look.
        for (const [w, a] of [[0.52, 0.3], [0.42, 0.36], [0.3, 0.42], [0.19, 0.5]]) {
          c.save();
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.arc(p.x, p.y, 900, yaw - w, yaw + w);
          c.closePath();
          c.clip();
          glow(p.x, p.y, 900, "255,240,210", a);
          c.restore();
        }
        glow(p.x, p.y, 120, "255,220,170", 0.3);
      } else glow(p.x, p.y, out ? 150 : 170, out ? "170,200,255" : "255,214,160", out ? 0.3 : 0.1);
      if (!high) glow(g.boss.x, g.boss.y, 210, "255,70,50", 0.12 + late * 0.1);
      for (const s of stations(g)) if (s.kind !== "mirror" && upstairs(s) === high) glow(s.x, s.y, 120, "120,230,90", 0.12);
      for (const l of g.lures) if (l.awake > 0.05) glow(lure(l.id).bx, lure(l.id).by, 250, "255,186,92", 0.5 * l.awake);
      for (const v of [g.van && { x: g.van.x, y: 1478, dir: -1 }, g.truck && { x: g.truck.x, y: 1478, dir: -1 }, ...g.cars]) if (v) glow(v.x + 260 * v.dir, v.y, 300, "255,236,200", 0.7 * late);
      if (g.phase === "drive") glow(g.car.x + Math.cos(g.car.a) * 240, g.car.y + Math.sin(g.car.a) * 240, 260, "255,236,200", 0.6 * late);
      for (const s of g.shows) glow(s.x, s.y, s.size * 0.8, s.name === "blast" || s.name === "hit" ? "255,190,80" : "220,220,200", 0.22 * (1 - s.age / s.life));
    },
  };
}
