/** Everything that moves, as cut-outs that turn towards you, plus the glows and shadows around them. */

import atlas from "../atlas.json";
import effects from "../effects.json";
import { NOTES, PINGS } from "../content";
import { DOG_STOPS, PULL, bossPhase, lure, objective, stations, nightfall, skyTime, type Game } from "../engine";
import { mapTo, trail } from "../path";
import { POSES, bossHeight, bossName, heroPose } from "../render/actors";
import { RECTS } from "../render/art";
import { BINS, upstairs } from "../world";
import { Batch, type GL, type RGBA, type V3 } from "./gl";
import { MIRROR, STAND, SWAPS, WINDOWS, blocked } from "./house";
import { HUES } from "./hats";
import { gesture, moodOf, type Pose } from "./model";
import { LOFT_LAMPS, LOFT_SWAPS } from "./upstairs";
import type { Rect, Shape } from "./puff";

type UV = [number, number, number, number, number, number, number, number];
const hex = (s: string, a = 1): RGBA => [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255, a];
const GREEN = "#7ED04A", RED = "#FF4A34", GLOW = "#FFC766";
const NOTE = ["#F2D24B", "#E88BB0", "#8FCB4F", "#F0924A", "#C9A6E4"];

/** These have real furniture to be while they sleep. */
const BUILT = new Set<string>([...SWAPS, ...LOFT_SWAPS]);

/** Something with a body: a picture blown up like a cushion or cut from a plank, standing somewhere and looking somewhere. */
export type Thing = { from: "atlas" | "walk" | "act"; name: string; rect: Rect; x: number; y: number; z: number; h: number; turn: number; spin: number; sx: number; sy: number; shape: Shape; thick: number; tone: number; mine: boolean };

/** Somebody sculpted. */
export type Actor = { model: string; x: number; y: number; z: number; h: number; turn: number; spin: number; sx: number; sy: number; walk: number; walking: boolean; pose: Pose; jelly: [number, number, number, number]; tone: number; mine: boolean; hue?: readonly [number, number, number]; gloss?: number; glow?: number; deep?: number; wide?: boolean };

/** What the monster wears, if anything: where, and how tall he is. */
export type Hat = { x: number; y: number; z: number; h: number; turn: number; spin: number; sx: number; sy: number };
export type Crowd = { hat: Hat | null; actors: Actor[]; things: Thing[]; atlas: Batch; flat: Batch; shade: Batch; glow: Batch };
export const makeCrowd = (gl: GL): Crowd => ({ hat: null, actors: [], things: [], atlas: new Batch(gl), flat: new Batch(gl), shade: new Batch(gl), glow: new Batch(gl) });

type Stand = { flip?: boolean; spin?: number; sx?: number; sy?: number; tint?: RGBA; side?: V3; sway?: number };

/** Who is looking: the horizontal direction to their right, where they stand, and where the player is heading. */
export type Looker = { right: V3; x: number; y: number; z: number; pitch: number; top: boolean; yaw: number; heading: number };

export function gather(c: Crowd, g: Game, look: Looker, sheet: { w: number; h: number }, touch: boolean, eyes: boolean, sculpted: (name: string) => boolean) {
  for (const b of [c.atlas, c.flat, c.shade, c.glow]) b.clear();
  c.things = [];
  c.actors = [];
  c.hat = null;
  const t = g.elapsed, p = g.player, late = nightfall(skyTime(g));

  /** An upright picture: `h` tall, feet at height z. */
  const up = (b: Batch, uv: UV, w: number, h: number, x: number, y: number, z: number, o: Stand = {}) => {
    const r = o.side ?? look.right, cs = Math.cos(o.spin ?? 0), sn = Math.sin(o.spin ?? 0), hw = (w * (o.sx ?? 1)) / 2, hh = (h * (o.sy ?? 1)) / 2;
    const at = (a: number, v: number): V3 => {
      const q = a * cs - v * sn, k = a * sn + v * cs;
      return [x + r[0] * q + (v > 0 ? (o.sway ?? 0) * r[0] : 0), y + r[1] * q + (v > 0 ? (o.sway ?? 0) * r[1] : 0), z + hh + k];
    };
    const f = o.flip ? -1 : 1;
    b.quad([at(-hw * f, hh), at(hw * f, hh), at(hw * f, -hh), at(-hw * f, -hh)], uv, o.tint ?? [1, 1, 1, 1], [x, y]);
  };
  const box = (r: number[], W: number, H: number): UV => [r[0] / W, r[1] / H, (r[0] + r[2]) / W, r[1] / H, (r[0] + r[2]) / W, (r[1] + r[3]) / H, r[0] / W, (r[1] + r[3]) / H];
  /** `size` is the longest side, or the height when `tall`. */
  const cast = (name: string, x: number, y: number, z: number, size: number, o: Stand & { tall?: boolean } = {}) => {
    const r = RECTS[name];
    if (!r) return;
    const s = size / (o.tall ? r[3] : Math.max(r[2], r[3]));
    up(c.atlas, box(r as unknown as number[], atlas.w, atlas.h), r[2] * s, r[3] * s, x, y, z, o);
  };
  type Body = { tall?: boolean; spin?: number; sx?: number; sy?: number; turn?: number; shape?: Shape; thick?: number; tone?: number; mine?: boolean; flip?: boolean };
  /** The same, with a body. Without a `turn` it looks at whoever is watching. */
  const stand = (name: string, x: number, y: number, z: number, size: number, o: Body = {}) => {
    const r = RECTS[name];
    if (!r) return;
    const h = o.tall ? size : (size * r[3]) / Math.max(r[2], r[3]);
    c.things.push({ from: "atlas", name, rect: r, x, y, z, h, turn: o.turn ?? Math.atan2(look.y - y, look.x - x), spin: o.spin ?? 0, sx: (o.sx ?? 1) * (o.flip ? -1 : 1), sy: o.sy ?? 1, shape: o.shape ?? "puff", thick: o.thick ?? 0.2, tone: o.tone ?? 1, mine: !!o.mine });
  };
  /** Somebody or something with a real body, if it has arrived. Says no when it has not. */
  const sculpt = (model: string, x: number, y: number, z: number, h: number, turn: number, o: Partial<Actor> = {}) => {
    if (!sculpted(model)) return false;
    c.actors.push({ model, x, y, z, h, turn, spin: 0, sx: 1, sy: 1, walk: 0, walking: false, pose: {}, jelly: [0, 0, 0, 0], tone: 1.1, mine: false, ...o });
    return true;
  };
  const cellUv = (col: number, row: number, pad = 0): UV => box([col * 128 + pad, row * 128 + pad, 128 - pad * 2, 128 - pad * 2], effects.w, effects.h);
  const cell = (name: keyof typeof effects.cells, pad = 0) => cellUv(effects.cells[name][0], effects.cells[name][1], pad);
  const DOT = cell("circle5", 60);
  /** A picture lying on the floor. */
  const lie = (b: Batch, uv: UV, x: number, y: number, z: number, rx: number, ry: number, tint: RGBA, a = 0) => {
    const cs = Math.cos(a), sn = Math.sin(a), at = (i: number, j: number): V3 => [x + i * cs - j * sn, y + i * sn + j * cs, z];
    b.quad([at(-rx, -ry), at(rx, -ry), at(rx, ry), at(-rx, ry)], uv, tint, [x, y]);
  };
  const halo = (x: number, y: number, z: number, size: number, color: string, a: number, name: keyof typeof effects.cells = "circle5", spin = 0) =>
    up(c.glow, cell(name), size, size, x, y, z - size / 2, { tint: hex(color, a), spin });
  const shadow = (x: number, y: number, r: number, a = 0.5) => lie(c.shade, cell("circle5"), x, y, 0.7, r * 1.5, r * 1.15, [0.05, 0.02, 0.03, a]);
  const circle = (x: number, y: number, r: number, color: string, a: number) => lie(c.shade, cell("circle3"), x, y, 1.2, r * 1.12, r * 1.12, hex(color, a));

  // Lamps glow.
  for (const [x, y, z, r] of [[914, 828, 128, 230], [1077, 365, 78, 120], [964, 1028, 78, 120], [1742, 364, 80, 110], [1090, 520, 191, 170], [1880, 560, 191, 170], [1090, 930, 191, 170], [1465, 760, 191, 170], [1840, 984, 191, 170], [1465, 480, 191, 150]]) if (g.power <= 0) halo(x, y, z, r, "#FFC27A", 0.1 + late * 0.2);

  if (upstairs(p) && g.power <= 0) for (const l of LOFT_LAMPS) halo(l.x, l.y, 191, 170, "#FFC27A", 0.1 + late * 0.2);

  // Light that falls through the windows: gold from the sun, then pale from the moon.
  if (g.power <= 0 || late > 0.2) {
    const sun = Math.max(0, 1 - late * 1.7), color = sun > 0.05 ? "#FFB35A" : "#E9D9E8", a = sun > 0.05 ? 0.36 * sun + 0.05 : 0.1 * late;
    for (const y of WINDOWS.west) {
      for (let i = 0; i < 3; i++) {
        const o = (i - 1) * 24, k = a * (0.8 + 0.2 * Math.sin(t * 0.6 + i * 2));
        c.glow.quad([[880, y + o - 11, 156], [880, y + o + 11, 156], [1140, y + o + 46, 2], [1140, y + o - 24, 2]], cell("trace7", 30), hex(color, k), [900, y]);
        c.glow.quad([[880, y + o, 160], [880, y + o, 96], [1150, y + o + 10, 0], [1060, y + o + 10, 0]], cell("trace7", 34), hex(color, k * 0.7), [900, y]);
      }
      lie(c.glow, cell("window2"), 1090, y + 10, 1.4, 88, 58, hex(color, a * 1.1), 0.08);
    }
    for (const x of WINDOWS.south) lie(c.glow, cell("window2"), x, 1000, 1.4, 44, 46, hex("#E9D9E8", 0.12 * late));
  }
  // Dust that only shows in the light, and fireflies over the lawn.
  for (let i = 0; i < (touch ? 36 : 90); i++) {
    const x = 900 + ((i * 397) % 1120) + Math.sin(t * 0.21 + i) * 36, y = 380 + ((i * 211) % 640) + Math.cos(t * 0.17 + i * 2) * 30, z = 24 + ((i * 53) % 130) + Math.sin(t * 0.4 + i) * 16;
    halo(x, y, z, 3.4, "#FFE2B0", 0.18 + 0.3 * Math.max(0, Math.sin(t * 0.7 + i * 1.9)));
  }
  for (let i = 0; i < 34; i++) {
    const yard = i % 3 === 0, x = ((i * 397) % 760) + (yard ? 1580 : 90) + Math.sin(t * 0.5 + i) * 46, y = (yard ? 1230 + ((i * 53) % 100) : 480 + ((i * 211) % 800)) + Math.cos(t * 0.7 + i * 2) * 30;
    const a = Math.max(0, Math.sin(t * 1.6 + i * 1.7)) * late;
    if (a > 0.05) halo(x, y, 40 + ((i * 31) % 90) + Math.sin(t + i) * 14, 20, "#FFE278", a);
  }
  if (g.power <= 0) for (const [x, z, r] of [[1095, 86, 190], [1812, 92, 130]]) halo(x, x > 1500 ? 372 : 818, z, r, "#FFECC0", 0.13 + Math.sin(t * 7) * 0.03 + Math.sin(t * 17) * 0.025);
  // The grill burns.
  if (!g.choresDone.includes("grill")) up(c.glow, cellUv(Math.floor(t * 14) % 16, effects.rows.fire), 74, 74, 562, 418, 52, { tint: [1, 0.8, 0.6, 0.85] });

  // The boss.
  const b = g.boss;
  if (b.hp > 0 && !upstairs(p)) {
    // Even he has to fit under the ceiling.
    const name = bossName(g), size = bossHeight(g) * 0.8, fall = b.drop > 0 ? Math.pow(b.drop / 1.2, 0.7) * 900 : 0;
    const jump = name === "boss-jump" && !fall ? Math.abs(Math.sin(t * 12)) * 30 : name === "boss-laugh" ? Math.abs(Math.sin(t * 14)) * 10 : 0;
    const beat = Math.sin(t * (b.moving ? 12 : 2.3)) * 0.024, squash = b.pose === "hurt" && b.poseFor > 0 ? 0.2 * (b.poseFor / 0.55) : 0, landed = b.drop <= 0 && t < 1.6 ? Math.max(0, 1.6 - t) * 0.55 : 0;
    const runs = name.startsWith("boss-run") || name === "boss-throw" || name === "boss-aim", toRight = Math.cos(b.facing > 0 ? 0 : Math.PI) * look.right[0] > 0;
    const mood = `boss-${moodOf(name, bossPhase(g) === 2)}`, model = sculpted(mood) ? mood : sculpted("boss-smug") ? "boss-smug" : "";
    const shiver = g.duel || bossPhase(g) === 3 ? 1 : 0;
    if (model) c.actors.push({
      model, x: b.x + (shiver ? Math.sin(t * 40) * 1.4 : 0), y: b.y, z: fall + jump, h: size * 0.96, spin: b.moving ? Math.sin(t * (bossPhase(g) === 3 ? 15 : 8)) * 0.1 : 0, sx: 1 - beat + squash + landed, sy: 1 + beat - squash - landed, walk: 0, walking: false, pose: {},
      turn: b.moving ? Math.atan2(b.goal.y - b.y, b.goal.x - b.x) : g.duel && !eyes ? Math.atan2((p.y - b.y) / 60 + (look.y - b.y) / 160, (p.x - b.x) / 60 + (look.x - b.x) / 160) : Math.atan2(p.y - b.y, p.x - b.x) + Math.sin(t * 1.1) * 0.08, jelly: [t * (b.moving ? 9 : 2.6), b.moving ? 0.05 : 0.022, 0.018, name === "boss-laugh" ? 0.02 : 0.004], tone: 0.94, mine: false, gloss: 0.08, hue: HUES[g.plan.task],
    });
    if (model) {
      const { x, y, z, h, turn, spin, sx, sy } = c.actors[c.actors.length - 1];
      c.hat = { x, y, z, h, turn, spin, sx, sy };
    }
    else stand(name, b.x, b.y, fall + jump, size, { tall: true, flip: runs && !toRight, sx: 1 - beat + squash + landed, sy: 1 + beat - squash - landed, thick: 0.34, turn: runs ? undefined : Math.atan2(p.y - b.y, p.x - b.x) + Math.sin(t * 1.3) * 0.1 });
    shadow(b.x, b.y, size * 0.44 * (1 - fall / 1400), 0.62);
    if (bossPhase(g) === 2) halo(b.x, b.y - 4, size * 0.55, size * 1.9, RED, 0.12 + 0.06 * Math.sin(t * 6));
  }

  // Pets, and things that wait for you.
  const pet = (kind: "dog" | "cat", q: Game["dog"], size: number) => {
    const name = q.happy > 0 && kind === "dog" ? "dog-sit" : q.moving ? `${kind}${1 + (Math.floor(t * 7) % 2)}` : kind === "dog" ? "dog-sit" : "cat0";
    const way = q.moving ? Math.atan2(q.ty - q.y, q.tx - q.x) : q.happy > 0 ? Math.atan2(p.y - q.y, p.x - q.x) : q.facing > 0 ? 0.5 : Math.PI - 0.5, hop = q.moving ? Math.abs(Math.sin(t * 9)) * 5 : q.happy > 0 ? Math.abs(Math.sin(t * 9)) * 9 : 0;
    if (!sculpt(kind, q.x, q.y, hop, kind === "dog" ? 64 : 56, way, { spin: q.moving ? Math.sin(t * 9) * 0.07 : 0, sy: 1 + Math.sin(t * 2.4) * 0.012, gloss: 0.08 })) stand(name, q.x, q.y, 0, size, { flip: q.facing * look.right[0] < 0, thick: 0.24, sy: 1 + (q.happy > 0 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0) });
    shadow(q.x, q.y, size * 0.34);
  };
  pet("dog", g.dog, 84);
  if (g.catOnDesk) stand("cat-nap", 1808, 404, 74, 70, { sy: 1 + Math.sin(t * 2) * 0.03 });
  else pet("cat", g.cat, 72);
  if (g.task?.id === "vacuum") for (const q of g.task.bunnies) {
    stand("bunny", q.x, q.y, Math.abs(Math.sin(t * 6 + q.x)) * 13, 42);
    shadow(q.x, q.y, 16);
  }
  if (g.task?.id !== "trash" && !g.choresDone.includes("trash")) stand("trash", 1664, 950, 0, 52, { thick: 0.4 });
  NOTES.forEach((n, i) => {
    if (g.notes[i]) return;
    stand("note", n.x, n.y, 26 + Math.sin(t * 2 + i) * 7, 26, { shape: "slab", thick: 0.05, turn: t * 1.4 + i });
    halo(n.x, n.y + 1, 40, 64, "#FFE27A", 0.3 + Math.sin(t * 3 + i) * 0.1);
  });
  // The street, seen from the pavement.
  const drive = (name: string, x: number, size: number, y = 1478, dir = -1) => {
    // The noses of the cars point to the left in their own space.
    if (!sculpt(name, x, y, Math.sin(t * 22 + x * 0.01) * 0.8, { "car-taxi": 92, "car-pickup": 98, "car-ice": 168, "car-truck": 142 }[name] ?? 100, (-Math.PI / 2) * dir, { gloss: 0.75, wide: true })) stand(name, x, y, Math.sin(t * 22 + x * 0.01) * 1.2, size, { shape: "slab", thick: 0.3, turn: -Math.PI / 2, flip: dir > 0 });
    shadow(x, y, size * 0.42, 0.5);
    if (late < 0.1) return;
    halo(x + size * 0.46 * dir, y + 2, 46, 170, "#FFE9B8", 0.75 * late);
    lie(c.glow, cell("trace7", 20), x + size * 1.1 * dir, y - 10, 1.4, 60, size * 0.75, hex("#FFE9B8", 0.48 * late), (-Math.PI / 2) * dir);
  };
  for (const v of g.cars) drive(v.sprite, v.x, 250, v.y, v.dir);
  // Yours.
  sculpt("car-red", g.car.x, g.car.y, g.phase === "drive" ? Math.sin(t * 24) * 0.7 : 0, 88, g.car.a - Math.PI / 2, { gloss: 0.75, wide: true, tone: 1 });
  shadow(g.car.x, g.car.y, 92, 0.6);
  if (g.van) drive("car-ice", g.van.x, 250);
  if (g.truck) drive("car-truck", g.truck.x, 330);

  // Furniture with opinions.
  for (const l of g.lures) {
    const at = lure(l.id), k = l.awake, on = k > 0.35, tt = t + at.x, pop = on ? 1 + Math.sin(Math.min(1, (k - 0.35) * 2.4) * Math.PI) * 0.22 : 1, w = on ? Math.sin(tt * 9) * 0.05 * k : Math.sin(tt * 1.8) * 0.018;
    const s = STAND[l.id] ?? { x: at.bx, y: at.by, z: 0, size: at.size, shape: "puff" as const, thick: 0.24, turn: 0 }, z = s.z, base = ((90 + s.turn) * Math.PI) / 180, to = Math.atan2(p.y - s.y, p.x - s.x);
    // Asleep it minds its own business. Awake it turns towards you.
    const turn = base + Math.atan2(Math.sin(to - base), Math.cos(to - base)) * Math.min(1, k * 1.2) * 0.85;
    const lift = z + (on ? Math.abs(Math.sin(tt * 4.5)) * 7 * k : 0), side = l.id === "mow" ? Math.PI / 2 : 0;
    if ((on || !BUILT.has(l.id)) && !("tall" in s && sculpt(l.id, s.x, s.y, lift, s.tall * (1 + k * 0.1) * pop, turn - side, { sx: 1 - w, sy: 1 + w, spin: on ? Math.sin(tt * 4.5) * 0.08 : 0, gloss: 0.16, glow: on ? 0.22 : 0 }))) stand(`${l.id}${on ? 1 : 0}`, s.x, s.y, z + (on ? Math.abs(Math.sin(tt * 4.5)) * 7 * k : 0), s.size * (1 + k * 0.14) * pop, { sx: 1 - w, sy: 1 + w, spin: on ? Math.sin(tt * 4.5) * 0.09 : 0, turn, shape: on ? "puff" : s.shape, thick: s.thick });
    if (k <= 0.02) continue;
    halo(s.x, s.y, z + at.size * 0.5, at.size * 2.3, GLOW, 0.24 * k);
    circle(at.x, at.y, PULL * k * (0.96 + Math.sin(t * 5) * 0.03), GLOW, 0.42 * k);
    lie(c.shade, cellUv(Math.floor(t * 16) % 16, effects.rows.ring), at.x, at.y, 2, PULL * k, PULL * k * 1.5, hex(GLOW, 0.42 * k), t * 0.5);
    for (let i = 0; i < 3; i++) circle(at.x, at.y, PULL * (1 - ((t * 0.7 + i / 3) % 1)), GLOW, 0.2 * k);
    if (!l.pulling) continue;
    // The beam: from its smile to your chest.
    const z1 = z + s.size * 0.5, dx = p.x - s.x, dy = p.y - s.y, len = Math.hypot(dx, dy) || 1, end = Math.max(0.2, 1 - 46 / len), nx = -dy / len, ny = dx / len, x2 = s.x + dx * end, y2 = s.y + dy * end;
    c.glow.quad([[s.x + nx * 9, s.y + ny * 9, z1], [s.x - nx * 9, s.y - ny * 9, z1], [x2 - nx * 44, y2 - ny * 44, 62], [x2 + nx * 44, y2 + ny * 44, 62]], cell("trace7", 26), hex(RED, 0.5), [at.x, at.y]);
    for (let i = 0; i < 6; i++) {
      const q = 1 - ((t * 1.5 + i / 6) % 1);
      halo(s.x + dx * end * q, s.y + dy * end * q, z1 + (62 - z1) * q, 26 + 74 * q, "#FFB09A", 0.42, "circle2", t * 3);
    }
  }

  // The next green place, and the way there. The others wait until you stand next to them.
  const next = objective(g);
  if (g.phase !== "drive") for (const s of stations(g)) {
    if (s.kind === "mirror" || upstairs(s) !== upstairs(p) || !(next && Math.hypot(next.x - s.x, next.y - s.y) < 5) && Math.hypot(s.x - p.x, s.y - p.y) > 130) continue;
    const big = s.kind === "chore" ? 46 : 30, pulse = (t * 0.9 + s.x) % 1;
    circle(s.x, s.y, big, GREEN, 0.95);
    circle(s.x, s.y, big + pulse * 44, GREEN, 0.8 * (1 - pulse));
    lie(c.shade, cellUv(Math.floor(t * 16) % 16, effects.rows.ring), s.x, s.y, 2, big * 1.5, big * 2.2, hex(GREEN, 0.9));
    c.glow.quad([[s.x - look.right[0] * big, s.y - look.right[1] * big, 150], [s.x + look.right[0] * big, s.y + look.right[1] * big, 150], [s.x + look.right[0] * big, s.y + look.right[1] * big, 0], [s.x - look.right[0] * big, s.y - look.right[1] * big, 0]],
      cell("trace7", 18), hex(GREEN, 0.2 + Math.sin(t * 3) * 0.05), [s.x, s.y]);
  }
  const mark = (q: { x: number; y: number } | undefined, on: boolean) => q && on && circle(q.x, q.y, 54 + Math.sin(t * 5) * 6, GREEN, 0.95);
  mark(g.task?.id === "dog" ? DOG_STOPS[g.task.stop] : undefined, true);
  mark(BINS, g.task?.id === "trash");
  mark(g.phase === "drive" ? { x: 2428, y: 880 } : undefined, true);
  // A flashlight on the dresser.
  if (!g.torch) halo(2020, 1000, 74, 60, "#FFE9A8", 0.35 + 0.15 * Math.sin(t * 4));
  const goal = next;
  if (goal && !g.duel && !g.trance && (g.phase === "play" || g.phase === "drive")) {
    trail(mapTo(goal.x, goal.y), p.x, p.y, 44).forEach((m, i) => {
      const a = Math.max(0.45, 1 - i * 0.04) * (0.75 + 0.25 * Math.sin(t * 7 - i * 0.9)), cs = Math.cos(m.a), sn = Math.sin(m.a), tint = hex(GREEN, a);
      for (const s of [-1, 1]) {
        const at = (f: number, w: number): V3 => [m.x + cs * f - sn * w * s, m.y + sn * f + cs * w * s, 1.6];
        c.shade.quad([at(17, 0), at(5, 0), at(-11, 15), at(1, 15)], DOT, tint, [m.x, m.y]);
      }
    });
  }

  // Paper from above, paper from you, and the stars you earned for nothing.
  for (const q of g.balls) {
    const k = Math.max(0, Math.min(1, q.age / q.time));
    circle(q.tx, q.ty, 48, RED, 0.45 + k * 0.55);
    lie(c.shade, cell("circle5"), q.tx, q.ty, 1, 60 * k + 6, 60 * k + 6, [0.1, 0, 0, 0.8 * k]);
    if (q.age > 0) stand("fx-paper", q.x + (q.tx - q.x) * k, q.y + 130 + (q.ty - q.y - 130) * k, 130 * (1 - k) + Math.sin(k * Math.PI) * 170, 50, { spin: t * 9, thick: 0.42 });
  }
  for (const f of g.flyers) {
    const k = f.age / f.time;
    if (k < 0) continue;
    const at = (s: number) => [f.x + (b.x - f.x) * s, f.y + 62 + (b.y - f.y - 62) * s, 74 + 26 * s + Math.sin(s * Math.PI) * 90] as const, e = k * k * (3 - 2 * k), legit = f.damage > 0;
    for (let i = 1; i < 7; i++) {
      const [x, y, z] = at(Math.max(0, e - i * 0.035));
      halo(x, y, z, 46 - i * 5, legit ? "#CFF0A0" : GLOW, 0.5 - i * 0.06);
    }
    const [x, y, z] = at(e);
    stand(f.sprite, x, y, z - 22, 46, { spin: t * 11, thick: 0.4 });
  }
  for (const q of g.pings) {
    if (q.warn > 0) continue;
    const kind = PINGS[q.tier], flap = Math.floor(q.age * (6 + q.tier * 2)) % 2 ? "b" : "a";
    const beat = Math.sin(q.age * (9 + q.tier * 2));
    if (!sculpt(`ping${q.tier}`, q.x, q.y + 50, 60 + Math.sin(q.age * 5) * 8 - kind.size * 0.4, kind.size * 1.05, Math.atan2(look.y - q.y - 50, look.x - q.x), { sx: 1 + beat * 0.13, sy: 1 - beat * 0.07, spin: Math.sin(q.age * 6) * 0.1, glow: 0.5, gloss: 0.1 })) stand(`ping${q.tier}${flap}`, q.x, q.y + 50, 62 + Math.sin(q.age * 5) * 8 - kind.size * 0.3, kind.size * 1.2, { spin: Math.sin(q.age * 6) * 0.1, tone: 1.25, thick: 0.22 });
    halo(q.x, q.y + 52, 66, kind.size * 2.4, kind.color, 0.26);
    shadow(q.x, q.y + 50, kind.size * 0.3, 0.35);
  }

  // Sparks and short films.
  for (const q of g.particles) {
    const k = 1 - q.age / q.life, y = q.y0 + 62, z = Math.max(1, 62 + q.y0 - q.y);
    if (q.sprite === "fx-puff") up(c.shade, cell("circle5"), q.size * (1 + q.age * 2.2), q.size * (1 + q.age * 2.2), q.x, y, z - q.size / 2, { tint: [0.92, 0.8, 0.62, 0.42 * k * Math.max(0, Math.min(1, (Math.hypot(q.x - look.x, y - look.y) - 130) / 170))] });
    else if (q.sprite) cast(q.sprite, q.x, y, z - q.size / 2, q.size * (q.sprite === "fx-puff" ? 0.6 + q.age * 1.4 : Math.min(1, k * 2)), { spin: q.sprite === "fx-star" ? 0 : q.spin * q.age });
    else up(c.flat, [0, 0, 1, 0, 1, 1, 0, 1], q.size * 0.6, q.size * 0.42, q.x, y, z, { spin: q.spin * q.age, tint: hex(q.color.length === 7 ? q.color : "#FFFFFF"), sx: Math.min(1, k * 2.2) });
  }
  for (const s of g.shows) {
    // A blast on your own nose would only blind you.
    if (!s.flat && Math.hypot(s.x - look.x, s.y - look.y) < (look.top ? 0 : 230)) continue;
    const f = Math.min(15, Math.floor((s.age / s.life) * 16)), uv = cellUv(f, effects.rows[s.name]), dust = s.name === "dust";
    if (s.flat) lie(dust ? c.shade : c.glow, uv, s.x, s.y, 3, s.size / 2, s.size * 0.72, hex(s.color, dust ? 0.9 : 1));
    else up(c.glow, uv, s.size, s.size, s.x, s.y + 2, s.z - s.size / 2, { tint: hex(s.color) });
    if (s.flat) up(dust ? c.shade : c.glow, uv, s.size * 0.8, s.size * 0.3, s.x, s.y + 3, 0, { tint: hex(s.color, 0.5) });
  }

  // You, for the mirror, for wet floors, and for the view over your shoulder.
  const pose = heroPose(g), cw = sheet.w / 4, ch = sheet.h / 3, tall = 126;
  const hop = pose.startsWith("cheer") ? Math.abs(Math.sin(t * 11)) * 16 : g.trance ? Math.abs(Math.sin(t * 11)) * 12 : p.walking ? Math.abs(Math.sin(p.step * Math.PI * 0.5)) * 3 : 0;
  const rel = Math.atan2(Math.sin(look.heading - look.yaw), Math.cos(look.heading - look.yaw));
  let col = 0, row = Math.abs(rel) < 0.8 ? 2 : Math.abs(rel) > 2.35 ? 0 : 1, flip = row === 1 && rel < 0;
  // In the mirror you see your face.
  if (eyes) [row, flip] = [0, false];
  if (pose) [col, row] = POSES[pose];
  else col = p.walking ? [1, 2, 3, 2][Math.floor(p.step) % 4] : 0;
  if (pose === "aim" || pose === "throw") flip = false;
  const me = `hero-${g.hero}`, chasing = bossPhase(g) === 3;
  if (g.phase === "drive") return { atlas: c.atlas.n, flat: c.flat.n };
  // A message that caught you hangs right in front of your nose. The same one that was flying.
  if (g.grab) {
    const { tier } = g.grab, h = 30 + tier * 9, far = look.top ? 0 : 72, wag = Math.sin(t * 26) * 0.09;
    if (look.top) sculpt(`ping${tier}`, p.x, p.y + 40, 120, h * 2.2, Math.PI / 2, { spin: wag, glow: 0.5, gloss: 0.1 });
    else sculpt(`ping${tier}`, look.x + Math.cos(look.yaw) * Math.cos(look.pitch) * far + look.right[0] * Math.sin(t * 30) * 1.6, look.y + Math.sin(look.yaw) * Math.cos(look.pitch) * far + look.right[1] * Math.sin(t * 30) * 1.6, look.z + Math.sin(look.pitch) * far + 5 - h / 2 + Math.cos(t * 23), h, look.yaw + Math.PI, { spin: wag, glow: 0.5, gloss: 0.1 });
  }
  if (sculpted(me)) c.actors.push({
    model: me, x: p.x + (g.grab || p.stun > 0 ? Math.sin(t * 55) * 2.5 : 0), y: p.y, z: hop, h: 124, turn: g.duel ? Math.atan2(b.y - p.y, b.x - p.x) : look.heading, spin: g.trance ? Math.sin(t * 11) * 0.12 : 0, sx: 1, sy: 1,
    walk: p.step * (chasing ? 3.4 : 2.9), walking: p.walking, pose: gesture(pose === "sprint" ? "" : pose, t, p.walking ? 1 : 0, g.task?.id === "mow" || g.task?.id === "vacuum", chasing), jelly: [0, 0, 0, 0], tone: 1.12, mine: true, gloss: 0.08,
  });
  else c.things.push({
    from: pose ? "act" : "walk", name: `${col}-${row}`, rect: [col * cw, row * ch, cw, ch], x: p.x, y: p.y, z: hop - tall * 0.045, h: tall, turn: Math.atan2(look.y - p.y, look.x - p.x), spin: g.trance ? Math.sin(t * 11) * 0.14 : 0,
    sx: flip ? -1 : 1, sy: 1, shape: "puff", thick: 0.13, tone: 1, mine: true,
  });
  const you = { atlas: c.atlas.n, flat: c.flat.n };
  const n = Math.floor(g.feels / 9);
  for (let i = 0; i < n; i++) {
    const a = t * 1.7 + (i / n) * Math.PI * 2;
    up(c.flat, [0, 0, 1, 0, 1, 1, 0, 1], 15, 15, p.x + Math.cos(a) * 42, p.y + Math.sin(a) * 30, 58 + Math.sin(t * 3 + i) * 9, { spin: Math.sin(t * 2 + i) * 0.4, tint: hex(NOTE[i % 5]) });
  }
  if (g.task?.id === "trash") stand("trash", p.x + look.right[0] * 30, p.y + look.right[1] * 30, 8, 50, { mine: true, thick: 0.4 });
  if (g.phase === "send" && sculpt("boss-cry", p.x, p.y, 122 + hop, 58, look.heading + Math.sin(t * 5) * 0.4, { spin: Math.sin(t * 9) * 0.12, hue: HUES[g.plan.task], tone: 0.94, gloss: 0.08, jelly: [t * 9, 0.05, 0.03, 0.01] })) {
    // Held up high, for everybody to see.
  } else if (g.phase === "send") stand("boss-caught", p.x, p.y, 118 + hop, 70, { spin: Math.sin(t * 9) * 0.12, mine: true, thick: 0.34 });
  if (g.trance) stand("fx-trophy", p.x, p.y, 132 + hop, 54, { spin: Math.sin(t * 6) * 0.3, mine: true, thick: 0.2 });
  shadow(p.x, p.y, 26);
  return you;
}

/** Is the bathroom mirror worth drawing? */
export const seesMirror = (x: number, y: number, yaw: number) =>
  y > MIRROR.y + 8 && y < 900 && x > 1280 && x < 1660 && Math.sin(yaw) < 0.35 && blocked(x, y, (MIRROR.x1 + MIRROR.x2) / 2, MIRROR.y + 4) > 0.98;
