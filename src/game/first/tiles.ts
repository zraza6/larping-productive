/** Big surfaces: floors, walls, roofs and streets, each with its own sharp, repeating picture. */

import { once } from "../render/art";
import { Batch, tiled, type GL, type V3 } from "./gl";

/** How many steps one picture covers, how polished it is, how much of the room it reflects, and how deep its joints look. */
const TILES = {
  oak: { scale: 190, gloss: 0.62, mirror: 0.85, bump: 5 }, plaster: { scale: 300, gloss: 0.12, mirror: 0, bump: 0.02 }, flower: { scale: 170, gloss: 0.1, mirror: 0, bump: 1 }, panel: { scale: 84, gloss: 0.42, mirror: 0, bump: 7 },
  check: { scale: 240, gloss: 0.8, mirror: 0.8, bump: 4 }, bath: { scale: 130, gloss: 0.85, mirror: 0.7, bump: 6 }, concrete: { scale: 320, gloss: 0.4, mirror: 0.45, bump: 4 }, grass: { scale: 330, gloss: 0.04, mirror: 0, bump: 9 },
  asphalt: { scale: 260, gloss: 0.7, mirror: 0.8, bump: 5 }, paving: { scale: 210, gloss: 0.35, mirror: 0.3, bump: 7 }, siding: { scale: 150, gloss: 0.2, mirror: 0, bump: 6 }, shingle: { scale: 170, gloss: 0.3, mirror: 0, bump: 8 },
} as const;
export type Tile = keyof typeof TILES;
export const TILE = Object.keys(TILES) as Tile[];
export const finishOf = (t: Tile) => TILES[t];

export async function loadTiles(): Promise<Record<Tile, HTMLImageElement>> {
  const list = await Promise.all(TILE.map((t) => once(`/art/tiles/${t}.webp`)));
  return Object.fromEntries(TILE.map((t, i) => [t, list[i]])) as Record<Tile, HTMLImageElement>;
}
export const tileTextures = (gl: GL, art: Record<Tile, HTMLImageElement>) => Object.fromEntries(TILE.map((t) => [t, tiled(gl, art[t])])) as Record<Tile, WebGLTexture>;

/** A bricklayer. Give it four corners and it lays the pattern in the right size. */
export class Mason {
  batches = {} as Record<Tile, Batch>;
  constructor(gl: GL) {
    for (const t of TILE) this.batches[t] = new Batch(gl, true);
  }
  /** Corners: top left, top right, bottom right, bottom left. `from` keeps the pattern going across neighbours. */
  quad(tile: Tile, p: [V3, V3, V3, V3], o: { from?: [number, number]; k?: number; tint?: [number, number, number]; high?: number } = {}) {
    const s = TILES[tile].scale, len = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), [u0, v0] = (o.from ?? [0, 0]).map((v) => v / s), w = len(p[0], p[1]) / s, h = o.high ? 1 : len(p[0], p[3]) / s, k = o.k ?? 1, [r, g, b] = o.tint ?? [1, 1, 1];
    this.batches[tile].quad(p, [u0, v0, u0 + w, v0, u0 + w, v0 + h, u0, v0 + h], [r * k, g * k, b * k, 1], [p[0][0], p[0][1]]);
  }
  floor(tile: Tile, x1: number, y1: number, x2: number, y2: number, z = 0, tint?: [number, number, number]) {
    this.quad(tile, [[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]], { from: [x1, y1], tint });
  }
}

/** From above, walls are cut at this height, like a doll's house. */
export const CUT = 86;

/** What covers the walls of a room: the upper part, and wooden panels up to the hip. */
export type Room = "living" | "bath" | "office" | "bedroom" | "garage" | "kitchen" | "siding";
const LOOK: Record<Room, { up: Tile; tint?: [number, number, number]; low?: Tile; lowTint?: [number, number, number] }> = {
  living: { up: "plaster", tint: [1.25, 1.2, 1.12], low: "panel" }, office: { up: "plaster", tint: [1.7, 1.02, 0.8], low: "panel" }, bedroom: { up: "flower", low: "panel" }, bath: { up: "bath" },
  kitchen: { up: "siding", tint: [0.86, 0.74, 0.52], low: "bath" }, garage: { up: "concrete", tint: [0.8, 0.8, 0.84] }, siding: { up: "siding" },
};
const HIP = 74;
export function raise(m: Mason, room: Room, ax: number, ay: number, bx: number, by: number, z0: number, z1: number) {
  const l = LOOK[room], from = Math.abs(bx - ax) > Math.abs(by - ay) ? ax : ay, split = l.low && z0 < HIP ? HIP : z0;
  if (z1 > split) m.quad(l.up, [[ax, ay, z1], [bx, by, z1], [bx, by, split], [ax, ay, split]], { from: [from, 0], tint: l.tint });
  if (l.low && split > z0) m.quad(l.low, [[ax, ay, split], [bx, by, split], [bx, by, z0], [ax, ay, z0]], { from: [from, 0], high: l.low === "panel" ? 1 : 0 });
}
