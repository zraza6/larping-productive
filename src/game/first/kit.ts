/** A carpenter's kit: boxes, tubes and balls in pixel-art materials. Everything solid in the house is built from these. */

import { Batch, type RGBA, type V3 } from "./gl";

const CELL = 128;
const COLS = 8;
/** Base colour, pattern, and whether faces get a dark outline like the rest of the art. */
const MATERIALS = {
  cream: ["#E9D5B0", "cloth"], creamDark: ["#D3BB92", "cloth"], red: ["#B4442F", "cloth"], quilt: ["#C2553F", "checks"], sheet: ["#F3E9D2", "cloth"], wood: ["#A9683A", "wood"], woodDark: ["#7A4628", "wood"], woodLight: ["#C88B52", "wood"],
  leaf: ["#5F7F2E", "leaf"], leafDark: ["#43611F", "leaf"], leafOlive: ["#8A8A2C", "leaf"], clay: ["#C06A3C", "plain"], pot: ["#E3D4B6", "plain"], china: ["#F2EFE6", "plain"], brass: ["#C99A3F", "metal"], iron: ["#4A4642", "metal"],
  steel: ["#A9A59B", "metal"], rubber: ["#2E2A28", "plain"], brick: ["#A9553B", "brick"], soil: ["#5E3A22", "leaf"], bark: ["#6E4526", "bark"], glass: ["#23201F", "glass"], screen: ["#5C6B58", "screen"], shade: ["#FFE7B4", "plain"],
  binGreen: ["#3F7A42", "plain"], paintRed: ["#BF3B2A", "plain"], paintCream: ["#EADFC4", "plain"], pink: ["#E99A8F", "leaf"], yellow: ["#F0B93A", "plain"], wicker: ["#B98246", "wicker"], paper: ["#F6EFDD", "paper"], black: ["#1C1915", "plain"],
  carrot: ["#E8812F", "plain"], water: ["#9FB9A8", "glass"], coat: ["#8A6236", "cloth"], coatGrey: ["#5B5F68", "cloth"], plum: ["#7A2A35", "plain"], keys: ["#D9CDB0", "keys"], stone: ["#B9AE98", "leaf"], coal: ["#33201A", "leaf"], shingle: ["#5A4A48", "shingle"], navy: ["#22334F", "cloth"], gold: ["#C98F3C", "cloth"], lamp: ["#FFB45E", "plain"],
} as const;
export type Material = keyof typeof MATERIALS;
const NAMES = Object.keys(MATERIALS) as Material[];
const ROWS = Math.ceil(NAMES.length / COLS);

/** Paints every material once, in chunky pixels. */
export function materialSheet(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL;
  const c = canvas.getContext("2d")!;
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mix = (hex: string, k: number) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))).join()})`;
  NAMES.forEach((name, i) => {
    const [base, look] = MATERIALS[name], x0 = (i % COLS) * CELL, y0 = Math.floor(i / COLS) * CELL, P = 2, N = CELL / P;
    const dot = (x: number, y: number, k: number, w = 1, h = 1) => {
      c.fillStyle = mix(base, k);
      c.fillRect(x0 + x * P, y0 + y * P, w * P, h * P);
    };
    for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
      // Patterns are drawn on a coarse grid, the grain on a fine one.
      const u = X / 4, v = Y / 4, x = Math.floor(u), y = Math.floor(v);
      let k = 1 + (r() - 0.5) * 0.05;
      if (look === "cloth") k = 1 + ((X + Y) % 2 ? 0.04 : -0.04) + (r() - 0.5) * 0.07;
      if (look === "wood" || look === "bark") k = 1 + Math.sin(v * 2.6 + Math.sin(u * 0.5) * 0.9) * 0.09 + Math.sin(v * 9 + Math.sin(u * 0.8) * 2) * 0.05 + (r() - 0.5) * 0.06;
      if (look === "bark") k = 1 + Math.sin(u * 2.3 + Math.sin(v * 0.6)) * 0.16 + (r() - 0.5) * 0.1;
      if (look === "leaf") k = [0.78, 0.92, 1, 1.12, 1.28][Math.floor(r() * 5)];
      if (look === "metal") k = 1 + (x > 3 && x < 7 ? 0.24 : 0) - (x > 11 ? 0.16 : 0);
      if (look === "checks") k = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 1 : 1.0;
      if (look === "brick") k = v % 4 > 3.5 || (u + (Math.floor(y / 4) % 2) * 4) % 8 > 7.5 ? 0.66 : 1 + (r() - 0.5) * 0.14;
      if (look === "shingle") k = y % 4 === 3 ? 0.62 : (x + (Math.floor(y / 4) % 2) * 2) % 4 === 3 ? 0.78 : 1 + (r() - 0.5) * 0.2;
      if (look === "wicker") k = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 0.86 : 1.1;
      if (look === "glass") k = 1 + (Math.abs(x - y) < 2 ? 0.7 : 0) + (Math.abs(x - y - 5) < 1 ? 0.4 : 0);
      if (look === "screen") k = 0.9 + (y % 2) * 0.1 + (y > 3 && y < 12 && x > 2 && x < 3 + ((y * 7) % 11) && y % 2 ? 0.75 : 0);
      if (look === "paper") k = y > 2 && y < 14 && y % 3 === 0 && x > 2 && x < 13 ? 0.72 : 1;
      if (look === "keys") k = x % 2 && y % 3 ? 0.78 : 1;
      dot(X, Y, k);
    }
    if (look === "checks") for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) {
      c.fillStyle = "#EBD9B4";
      c.fillRect(x0 + x * 32, y0 + y * 32, 32, 32);
      c.fillStyle = "#DCC398";
      c.fillRect(x0 + x * 32 + 8, y0 + y * 32 + 8, 16, 16);
    }
    if (["leaf", "bark", "shingle"].includes(look)) return;
    // The dark line around every plank and cushion.
    c.fillStyle = mix(base, 0.62);
    c.fillRect(x0, y0, CELL, 3);
    c.fillRect(x0, y0 + CELL - 3, CELL, 3);
    c.fillRect(x0, y0, 3, CELL);
    c.fillRect(x0 + CELL - 3, y0, 3, CELL);
    c.fillStyle = "rgba(255,250,235,.16)";
    c.fillRect(x0 + 3, y0 + 3, CELL - 6, 3);
  });
  return canvas;
}

type UV = [number, number, number, number, number, number, number, number];
/** The picture of a material: with its outline, or only the middle of it. */
function uv(m: Material, framed = true): UV {
  const i = NAMES.indexOf(m), p = framed ? 1 : 12, x1 = ((i % COLS) * CELL + p) / (COLS * CELL), y1 = (Math.floor(i / COLS) * CELL + p) / (ROWS * CELL), x2 = (((i % COLS) + 1) * CELL - p) / (COLS * CELL), y2 = ((Math.floor(i / COLS) + 1) * CELL - p) / (ROWS * CELL);
  return [x1, y1, x2, y1, x2, y2, x1, y2];
}
const tone = (k: number): RGBA => [k, k, k, 1];

/** Builds in the object's own space: x to its left, y towards its front, z up. Then puts it in the room and turns it. */
export class Kit {
  private ox = 0;
  private oy = 0;
  private oz = 0;
  private cs = 1;
  private sn = 0;
  private s = 1;
  constructor(public batch: Batch) {}
  /** `turn` in degrees: 0 faces the street, 90 the west, 180 the back garden, 270 the east. */
  at(x: number, y: number, turn = 0, z = 0, scale = 1) {
    const a = (turn * Math.PI) / 180;
    [this.ox, this.oy, this.oz, this.cs, this.sn, this.s] = [x, y, z, Math.cos(a), Math.sin(a), scale];
    return this;
  }
  /** From the object's own space to the world. */
  w([x, y, z]: V3): V3 {
    return [this.ox + (x * this.cs - y * this.sn) * this.s, this.oy + (x * this.sn + y * this.cs) * this.s, this.oz + z * this.s];
  }
  /** Any four corners. The light falls from above and a little from the front. */
  face(m: Material, a: V3, b: V3, c: V3, d: V3, framed = true, k = 1) {
    const p = [a, b, c, d].map((v) => this.w(v)) as [V3, V3, V3, V3], u = [0, 1, 2].map((i) => p[1][i] - p[0][i]), v = [0, 1, 2].map((i) => p[3][i] - p[0][i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((q) => q / len);
    // Which side of the face looks away from the object does not matter for the shade: up and sideways do.
    const shade = 0.82 + Math.abs(n[2]) * 0.24 + Math.abs(n[1]) * 0.12 - Math.abs(n[0]) * 0.04, cx = (p[0][0] + p[2][0]) / 2, cy = (p[0][1] + p[2][1]) / 2;
    this.batch.quad(p, uv(m, framed), tone(shade * k), [cx, cy]);
    return this;
  }
  /** A box from corner to corner. `lean` moves the top, `slim` makes the top smaller. */
  box(m: Material, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, o: { lean?: [number, number]; slim?: number; top?: Material; k?: number } = {}) {
    const [lx, ly] = o.lean ?? [0, 0], s = o.slim ?? 0, t = o.top ?? m, k = o.k ?? 1;
    const A: V3 = [x1 + s + lx, y1 + s + ly, z2], B: V3 = [x2 - s + lx, y1 + s + ly, z2], C: V3 = [x2 - s + lx, y2 - s + ly, z2], D: V3 = [x1 + s + lx, y2 - s + ly, z2];
    const a: V3 = [x1, y1, z1], b: V3 = [x2, y1, z1], c: V3 = [x2, y2, z1], d: V3 = [x1, y2, z1];
    this.face(m, D, C, c, d, true, k).face(m, B, A, a, b, true, 0.9 * k).face(m, A, D, d, a, true, 0.94 * k).face(m, C, B, b, c, true, 0.94 * k).face(t, A, B, C, D, true, k);
    if (z1 > 3) this.face(m, d, c, b, a, true, 0.55 * k);
    return this;
  }
  /** A tube, a pot, a lampshade. */
  tube(m: Material, x: number, y: number, z1: number, z2: number, r1: number, r2: number, n = 10, o: { lid?: Material | null; k?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, p = (ang: number, r: number, z: number): V3 => [x + Math.cos(ang) * r, y + Math.sin(ang) * r, z];
      this.face(m, p(a, r2, z2), p(b, r2, z2), p(b, r1, z1), p(a, r1, z1), false, (0.86 + 0.18 * Math.max(0, Math.sin(a - 0.6))) * (o.k ?? 1));
      if (o.lid !== null) this.face(o.lid ?? m, [x, y, z2], [x, y, z2], p(b, r2, z2), p(a, r2, z2), false, o.k ?? 1);
    }
    return this;
  }
  /** A round-ish lump, for leaves, cushions and laundry. */
  ball(m: Material, x: number, y: number, z: number, r: number, flat = 1, n = 9, rings = 5) {
    const p = (i: number, j: number): V3 => {
      const a = (i / n) * Math.PI * 2 + j * 0.35, b = (j / rings - 0.5) * Math.PI, bump = n > 11 ? 1 : 1 + Math.sin(i * 5.1 + j * 3.7 + x) * 0.07;
      return [x + Math.cos(a) * Math.cos(b) * r * bump, y + Math.sin(a) * Math.cos(b) * r * bump, z + Math.sin(b) * r * flat * bump];
    };
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) this.face(m, p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), false, 0.62 + (j / rings) * 0.52);
    return this;
  }
  /** A thin bar between two points. */
  bar(m: Material, a: V3, b: V3, t: number) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d) || 1, up = Math.abs(d[2] / len) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], norm = (q: number[]) => q.map((v) => v / (Math.hypot(...q) || 1));
    const s = norm(cross(d, up)), v = norm(cross(s, d)), at = (e: V3, i: number, j: number): V3 => [e[0] + (s[0] * i + v[0] * j) * t, e[1] + (s[1] * i + v[1] * j) * t, e[2] + (s[2] * i + v[2] * j) * t];
    for (const [i1, j1, i2, j2] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) this.face(m, at(a, i1, j1), at(b, i1, j1), at(b, i2, j2), at(a, i2, j2), false);
    return this;
  }
  /** A wheel that stands up, with its axle along x or y. */
  wheel(x: number, y: number, z: number, r: number, w: number, axle: "x" | "y", hub: Material = "steel", tyre: Material = "rubber", hollow = false) {
    const n = 14, p = (a: number, q: number, s: number): V3 => (axle === "x" ? [x + s, y + Math.cos(a) * q, z + Math.sin(a) * q] : [x + Math.cos(a) * q, y + s, z + Math.sin(a) * q]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, h = w / 2, inner = hollow ? 0.86 : 0.6;
      this.face(tyre, p(a, r, -h), p(b, r, -h), p(b, r, h), p(a, r, h), false);
      for (const s of [-h, h]) {
        this.face(tyre, p(a, r, s), p(b, r, s), p(b, r * inner, s), p(a, r * inner, s), false);
        if (!hollow) this.face(hub, p(a, r * inner, s), p(b, r * inner, s), p(b, 0, s), p(a, 0, s), false);
      }
      if (hollow && i % 2 === 0) this.bar(hub, p(a, r * 0.86, 0), p(a, 1, 0), 0.4);
    }
    return this;
  }
  /** A leaf that bends down under its own weight. */
  frond(m: Material, x: number, y: number, z: number, turn: number, long: number, wide: number, rise: number, drop: number) {
    const a = (turn * Math.PI) / 180, cx = Math.cos(a), sy = Math.sin(a), at = (t: number, s: number): V3 => {
      const w = wide * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * s;
      return [x + cx * long * t - sy * w, y + sy * long * t + cx * w, z + rise * t - drop * t * t - Math.abs(w) * 0.35];
    };
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) this.face(m, at(i / 4, 0), at((i + 1) / 4, 0), at((i + 1) / 4, s), at(i / 4, s), false, s > 0 ? 1.08 : 0.84);
    return this;
  }
}
