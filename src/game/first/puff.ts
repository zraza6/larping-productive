/**
 * Gives a flat picture a body.
 *
 * "puff" blows it up like a cushion: the further a pixel is from the edge, the further it comes towards you.
 * "slab" cuts it out of a thick plank. Either way you can walk around it.
 */

import { Batch, type GL, type RGBA, type V3 } from "./gl";

export type Shape = "puff" | "slab";
export type Rect = readonly [x: number, y: number, w: number, h: number];

const scratch = () => {
  const c = document.createElement("canvas");
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
};
let paper: ReturnType<typeof scratch> | null = null;

/** Builds the body one unit tall, standing on z = 0, facing +y. `thick` is half its depth, as a share of its height. */
export function body(gl: GL, picture: HTMLImageElement, r: Rect, shape: Shape, thick: number): Batch {
  const out = new Batch(gl, true), N = shape === "puff" ? 44 : 52, k = N / Math.max(r[2], r[3]), w = Math.max(4, Math.round(r[2] * k)), h = Math.max(4, Math.round(r[3] * k)), wide = r[2] / r[3];
  const [canvas, c] = (paper ??= scratch());
  canvas.width = w;
  canvas.height = h;
  c.clearRect(0, 0, w, h);
  c.drawImage(picture, r[0], r[1], r[2], r[3], 0, 0, w, h);
  const px = c.getImageData(0, 0, w, h).data, solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > (shape === "puff" ? 50 : 120);
  // How far every pixel is from the outside.
  const far = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) far[y * w + x] = solid(x, y) ? 99 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : far[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) far[y * w + x] = Math.min(at(x, y), at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) far[y * w + x] = Math.min(at(x, y), at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4);
  const round = Math.max(3, Math.min(w, h) * 0.34);
  /** Depth at a corner between four pixels. */
  const depth = (x: number, y: number) => {
    const d = Math.min(at(x - 1, y - 1), at(x, y - 1), at(x - 1, y), at(x, y));
    if (shape === "slab") return thick;
    const q = Math.min(1, d / round);
    return thick * Math.sqrt(1 - (1 - q) * (1 - q));
  };
  const W = picture.naturalWidth, H = picture.naturalHeight, X = (x: number) => (x / w - 0.5) * wide, Z = (y: number) => 1 - y / h, U = (x: number) => (r[0] + (x / w) * r[2]) / W, V = (y: number) => (r[1] + (y / h) * r[3]) / H;
  const tone = (a: V3, b: V3, d: V3): RGBA => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((q) => q / len);
    if (n[1] < 0) n = n.map((q) => -q);
    const lit = 0.74 + 0.24 * n[1] + 0.3 * n[2] - 0.16 * n[0], s = Math.max(0.5, Math.min(1.22, lit));
    return [s, s, s, 1];
  };
  const step = shape === "slab" ? 1 : 1;
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    if (!solid(x, y)) continue;
    const c4 = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]] as const, uv = c4.flatMap(([a, b]) => [U(a), V(b)]) as unknown as Parameters<Batch["quad"]>[1];
    if (shape === "puff") {
      const f = c4.map(([a, b]) => [X(a), depth(a, b), Z(b)] as V3) as [V3, V3, V3, V3], back = f.map(([a, b, z]) => [a, -b, z] as V3) as [V3, V3, V3, V3], s = tone(f[0], f[1], f[3]);
      out.quad(f, uv, s, [0, 0]);
      out.quad(back, uv, [s[0] * 0.8, s[1] * 0.8, s[2] * 0.8, 1], [0, 0]);
      continue;
    }
    // Rows of a slab are merged, so a cupboard is not two thousand squares.
    let run = x;
    while (run + 1 < w && solid(run + 1, y)) run++;
    if (x === 0 || !solid(x - 1, y)) {
      const uvRow = [U(x), V(y), U(run + 1), V(y), U(run + 1), V(y + 1), U(x), V(y + 1)] as const;
      out.quad([[X(x), thick, Z(y)], [X(run + 1), thick, Z(y)], [X(run + 1), thick, Z(y + 1)], [X(x), thick, Z(y + 1)]], uvRow, [1, 1, 1, 1], [0, 0]);
      out.quad([[X(x), -thick, Z(y)], [X(run + 1), -thick, Z(y)], [X(run + 1), -thick, Z(y + 1)], [X(x), -thick, Z(y + 1)]], uvRow, [0.72, 0.72, 0.72, 1], [0, 0]);
    }
    // The sides take the colour a little further in, where the outline ends.
    const inner = (dx: number, dy: number) => {
      const a = solid(x + dx * 2, y + dy * 2) ? 2 : solid(x + dx, y + dy) ? 1 : 0, ux = U(x + dx * a + 0.5), vy = V(y + dy * a + 0.5);
      return [ux, vy, ux, vy, ux, vy, ux, vy] as const;
    };
    if (!solid(x - 1, y)) out.quad([[X(x), -thick, Z(y)], [X(x), thick, Z(y)], [X(x), thick, Z(y + 1)], [X(x), -thick, Z(y + 1)]], inner(1, 0), [0.8, 0.8, 0.8, 1], [0, 0]);
    if (!solid(x + 1, y)) out.quad([[X(x + 1), thick, Z(y)], [X(x + 1), -thick, Z(y)], [X(x + 1), -thick, Z(y + 1)], [X(x + 1), thick, Z(y + 1)]], inner(-1, 0), [0.76, 0.76, 0.76, 1], [0, 0]);
    if (!solid(x, y - 1)) out.quad([[X(x), -thick, Z(y)], [X(x + 1), -thick, Z(y)], [X(x + 1), thick, Z(y)], [X(x), thick, Z(y)]], inner(0, 1), [1.1, 1.1, 1.1, 1], [0, 0]);
    if (!solid(x, y + 1)) out.quad([[X(x), thick, Z(y + 1)], [X(x + 1), thick, Z(y + 1)], [X(x + 1), -thick, Z(y + 1)], [X(x), -thick, Z(y + 1)]], inner(0, -1), [0.5, 0.5, 0.5, 1], [0, 0]);
  }
  return out;
}
