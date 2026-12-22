/** The upper floor from inside: walls, a stairwell with real depth, furniture, and a balcony over the street. */

import { UP, up } from "../world";
import * as f from "./furniture";
import { Batch, WHITE, type GL, type V3 } from "./gl";
import { Kit } from "./kit";

const HIGH = 212;
/** In the units of the picture, like the walls you bump into. `face` is what each side looks like. */
type Look = "flower" | "plain" | "cream" | "siding";
type Wall = { at: readonly [u1: number, v1: number, u2: number, v2: number]; front?: readonly [number, number] | Look; back?: Look; west?: Look; east?: Look };
/** Clean pieces of wall in the picture of the empty floor. */
const PIECES = { flower: [604, 87, 998, 200], plain: [1020, 87, 1384, 200], cream: [494, 321, 752, 421] } as const;

const WALLS: Wall[] = [
  { at: [211, 75, 586, 202], front: [87, 200] }, { at: [598, 75, 1003, 202], front: [87, 200] }, { at: [1015, 75, 1389, 202], front: [87, 200] },
  { at: [586, 75, 598, 310], west: "flower", east: "flower" }, { at: [1003, 75, 1015, 310], west: "flower", east: "plain" },
  { at: [195, 75, 211, 310], east: "flower" }, { at: [195, 310, 211, 493], east: "cream" }, { at: [195, 493, 211, 762], east: "flower" },
  { at: [1389, 75, 1405, 310], west: "plain" }, { at: [1389, 310, 1405, 493], west: "cream" }, { at: [1389, 493, 1405, 762], west: "flower" },
  { at: [211, 310, 408, 422], front: [321, 421], back: "flower", east: "cream" }, { at: [482, 310, 763, 422], front: [321, 421], back: "flower", west: "cream", east: "cream" },
  { at: [837, 310, 1009, 422], front: [321, 421], back: "flower", west: "cream" }, { at: [1009, 310, 1118, 422], front: [321, 421], back: "plain", east: "cream" }, { at: [1192, 310, 1389, 422], front: [321, 421], back: "plain", west: "cream" },
  { at: [211, 493, 408, 613], front: [504, 612], back: "cream", east: "flower" }, { at: [482, 493, 590, 613], front: [504, 612], back: "cream", west: "flower" },
  { at: [1010, 493, 1118, 613], front: [504, 612], back: "cream", east: "flower" }, { at: [1192, 493, 1389, 613], front: [504, 612], back: "cream", west: "flower" },
  { at: [586, 493, 597, 677], west: "flower", east: "cream", front: "cream" }, { at: [586, 735, 597, 762], west: "flower", east: "cream", back: "cream" },
  { at: [1003, 493, 1015, 677], west: "cream", east: "flower", front: "cream" }, { at: [1003, 735, 1015, 762], west: "cream", east: "flower", back: "cream" },
  { at: [211, 750, 592, 762], back: "flower", front: "siding" }, { at: [592, 750, 745, 762], back: "cream", front: "siding", east: "cream" },
  { at: [858, 750, 1009, 762], back: "cream", front: "siding", west: "cream" }, { at: [1009, 750, 1389, 762], back: "flower", front: "siding" },
];
/** For everything that cannot look through a wall. */
export const LOFT_WALLS = WALLS.map(({ at: [u1, v1, u2, v2] }) => ({ x1: up(u1, v1).x, y1: up(u1, v1).y, x2: up(u2, v2).x, y2: up(u2, v2).y }));
/** Stand there unless they are awake somewhere in the house tonight. */
export const LOFT_SWAPS = ["arcade", "piano", "guitar", "games", "treadmill"] as const;
export const LOFT_LAMPS = [[398, 262], [800, 275], [1200, 262], [640, 457], [1040, 457], [440, 690], [1200, 690], [925, 712]].map(([u, v]) => up(u, v));
/** The stairwell. */
const HOLE = { ...up(600, 517), x2: up(838, 0).x, y2: up(0, 638).y };

export type Loft = { floor: Batch; clean: Batch; facade: Batch; map: Batch; built: Batch; swaps: Record<string, Batch> };

export function buildUpstairs(gl: GL): Loft {
  const floor = new Batch(gl, true), clean = new Batch(gl, true), facade = new Batch(gl, true), map = new Batch(gl, true), built = new Batch(gl, true);
  const swaps = Object.fromEntries(LOFT_SWAPS.map((id) => [id, new Batch(gl, true)]));
  const X = (u: number) => up(u, 0).x, Y = (v: number) => up(0, v).y, tu = (u: number) => (u - 190) / 1220, tv = (v: number) => (v - 65) / 810;
  const lie = (x1: number, y1: number, x2: number, y2: number) => floor.quad([[x1, y1, 0], [x2, y1, 0], [x2, y2, 0], [x1, y2, 0]], [0, 0, 1, 0, 1, 1, 0, 1], WHITE, [0, 0]);
  // The floor goes around the stairwell.
  lie(X(195), Y(80), X(1405), HOLE.y);
  lie(X(195), HOLE.y, HOLE.x, HOLE.y2);
  lie(HOLE.x2, HOLE.y, X(1405), HOLE.y2);
  lie(X(195), HOLE.y2, X(1405), Y(762));
  lie(X(590), Y(762), X(1011), Y(812));

  /** One side of a wall, in pieces, so the light can fall off along it. */
  const side = (ax: number, ay: number, bx: number, by: number, piece: readonly [number, number, number, number], k: number, nx: number, ny: number, exact: boolean) => {
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 110)), wide = piece[2] - piece[0], w = len / n / 1.496, room = wide - w;
    for (let i = 0; i < n; i++) {
      const s = i / n, e = (i + 1) / n, x1 = ax + (bx - ax) * s, y1 = ay + (by - ay) * s, x2 = ax + (bx - ax) * e, y2 = ay + (by - ay) * e;
      const u1 = exact ? piece[0] + wide * s : piece[0] + (room > 0 ? (i * w) % room : 0), u2 = exact ? piece[0] + wide * e : u1 + Math.min(w, wide);
      clean.quad([[x1, y1, HIGH], [x2, y2, HIGH], [x2, y2, 0], [x1, y1, 0]], [tu(u1), tv(piece[1]), tu(u2), tv(piece[1]), tu(u2), tv(piece[3]), tu(u1), tv(piece[3])], [k, k, k, 1], [x1 + nx * 26, y1 + ny * 26, x2 + nx * 26, y2 + ny * 26]);
    }
  };
  const boards = (ax: number, ay: number, bx: number, by: number, ny: number) => {
    const n = Math.ceil(Math.abs(bx - ax) / 110);
    for (let i = 0; i < n; i++) {
      const x1 = ax + ((bx - ax) * i) / n, x2 = ax + ((bx - ax) * (i + 1)) / n;
      facade.quad([[x1, ay, HIGH], [x2, by, HIGH], [x2, by, 0], [x1, ay, 0]], [0.02, 0.07, 0.075, 0.07, 0.075, 0.86, 0.02, 0.86], WHITE, [x1, ay + ny * 40, x2, by + ny * 40]);
    }
  };
  for (const { at: [u1, v1, u2, v2], front, back, west, east } of WALLS) {
    const [x1, y1, x2, y2] = [X(u1), Y(v1), X(u2), Y(v2)];
    if (front === "siding") boards(x1, y2, x2, y2, 1);
    else if (typeof front === "string") side(x1, y2, x2, y2, PIECES[front as "cream"], 0.96, 0, 1, false);
    else if (front) side(x1, y2, x2, y2, [u1 + 1, front[0], u2 - 1, front[1]], 1, 0, 1, true);
    if (back) side(x2, y1, x1, y1, PIECES[back as "cream"], 0.9, 0, -1, false);
    if (west) side(x1, y1, x1, y2, PIECES[west as "cream"], 0.86, -1, 0, false);
    if (east) side(x2, y2, x2, y1, PIECES[east as "cream"], 0.9, 1, 0, false);
  }

  const k = new Kit(built), at = (u: number, v: number, turn = 0, z = 0, s = 1, kit = k) => kit.at(X(u), Y(v), turn, z, s), swap = (id: (typeof LOFT_SWAPS)[number], u: number, v: number, turn = 0) => at(u, v, turn, 0, 1, new Kit(swaps[id]));
  // A ceiling over everything but the balcony, beams, and a lamp in every room.
  k.at(0, 0);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 9; j++) {
    const a = X(200) + ((X(1400) - X(200)) * i) / 20, b = X(200) + ((X(1400) - X(200)) * (i + 1)) / 20, c = Y(200) + ((Y(762) - Y(200)) * j) / 9, d = Y(200) + ((Y(762) - Y(200)) * (j + 1)) / 9;
    k.face("paintCream", [a, c, HIGH], [b, c, HIGH], [b, d, HIGH], [a, d, HIGH], false, 0.8);
  }
  for (const v of [440, 478, 690]) k.box("woodDark", X(211), Y(v), HIGH - 9, X(1389), Y(v) + 9, HIGH);
  for (const p of LOFT_LAMPS) k.at(p.x, p.y).bar("iron", [0, 0, HIGH], [0, 0, 186], 0.8).tube("shade", 0, 0, 170, 187, 17, 8, 12, { k: 1.7 });
  // The roof you see from the balcony.
  k.at(0, 0);
  for (let i = 0; i < 16; i++) {
    const a = X(180) + ((X(1420) - X(180)) * i) / 16, b = X(180) + ((X(1420) - X(180)) * (i + 1)) / 16;
    for (let j = 0; j < 3; j++) k.face("shingle", [a, Y(740) - j * 70, 240 + j * 42], [b, Y(740) - j * 70, 240 + j * 42], [b, Y(784) - j * 70, 200 + j * 42], [a, Y(784) - j * 70, 200 + j * 42], false);
  }
  k.box("woodDark", X(180), Y(782), 194, X(1420), Y(785), 206);

  // Down the stairs: walls that go down, and steps between them.
  const { x, y, x2, y2 } = HOLE;
  k.at(0, 0).face("cream", [x, y, 0], [x2, y, 0], [x2, y, -HIGH], [x, y, -HIGH], false, 0.86).face("cream", [x, y2, 0], [x2, y2, 0], [x2, y2, -HIGH], [x, y2, -HIGH], false, 0.7).face("cream", [x, y, 0], [x, y2, 0], [x, y2, -HIGH], [x, y, -HIGH], false, 0.74).face("woodDark", [x, y, -HIGH], [x2, y, -HIGH], [x2, y2, -HIGH], [x, y2, -HIGH], false, 0.7);
  for (let i = 0; i < 12; i++) {
    const w = (x2 - x) / 12.6, a = x2 - i * w, z = -((i + 1) * HIGH) / 13;
    k.box("woodLight", a - w - 3, y + 2, z - 5, a, y2 - 2, z).box("creamDark", a - 2, y + 2, z, a, y2 - 2, z + HIGH / 13 - 5).box("red", a - w - 3.4, y + 50, z - 0.5, a, y2 - 50, z + 0.8);
  }
  /** White posts and a handrail. */
  const rail = (ax: number, ay: number, bx: number, by: number, tall = 58) => {
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 15)), flat = Math.abs(bx - ax) > Math.abs(by - ay), [w, d] = flat ? [0, 4] : [4, 0];
    k.at(0, 0).box("paintCream", Math.min(ax, bx) - w, Math.min(ay, by) - d, tall - 5, Math.max(ax, bx) + w, Math.max(ay, by) + d, tall).box("paintCream", Math.min(ax, bx) - w / 2, Math.min(ay, by) - d / 2, 6, Math.max(ax, bx) + w / 2, Math.max(ay, by) + d / 2, 10);
    for (let i = 0; i <= n; i++) {
      const px = ax + ((bx - ax) * i) / n, py = ay + ((by - ay) * i) / n, post = i === 0 || i === n;
      k.box("paintCream", px - (post ? 6 : 2.2), py - (post ? 6 : 2.2), 0, px + (post ? 6 : 2.2), py + (post ? 6 : 2.2), post ? tall + 10 : tall - 4);
    }
  };
  rail(x, y - 6, x2 + 20, y - 6);
  rail(x, y2 + 6, x2 + 20, y2 + 6);
  k.at(0, 0).bar("wood", [x2 + 4, y + 7, 58], [x + 20, y + 7, -HIGH + 74], 2.6);
  rail(X(592), Y(809), X(1009), Y(809), 62);
  rail(X(592), Y(764), X(592), Y(809), 62);
  rail(X(1009), Y(764), X(1009), Y(809), 62);
  // The way out to the balcony.
  k.at(0, 0).box("paintCream", X(745) - 6, Y(748), 0, X(745) + 3, Y(764), 170).box("paintCream", X(858) - 3, Y(748), 0, X(858) + 6, Y(764), 170).box("paintCream", X(745) - 6, Y(748), 162, X(858) + 6, Y(764), HIGH, { k: 0.96 });

  // Windows.
  const glass = [191 / 1400, 191 / 600, 313 / 1400, 191 / 600, 313 / 1400, 411 / 600, 191 / 1400, 411 / 600] as const;
  for (const u of [398, 1202]) {
    const wx = X(u), wy = Y(750) - 1.5;
    facade.quad([[wx + 56, wy, 160], [wx - 56, wy, 160], [wx - 56, wy, 56], [wx + 56, wy, 56]], glass, WHITE, [wx, wy - 30]);
    k.box("paintCream", wx - 62, wy - 6, 50, wx + 62, wy + 1, 56).box("paintCream", wx - 62, wy - 4, 160, wx + 62, wy + 1, 166);
  }
  for (const [u, s] of [[211, 1], [1389, -1]]) {
    const wx = X(u) + s * 1.5, wy = Y(454);
    facade.quad([[wx, wy + s * 38, 160], [wx, wy - s * 38, 160], [wx, wy - s * 38, 60], [wx, wy + s * 38, 60]], glass, WHITE, [wx + s * 30, wy]);
    k.box("paintCream", Math.min(wx, wx + s * 6), wy - 43, 54, Math.max(wx, wx + s * 6), wy + 43, 59);
  }
  facade.quad([[X(1252) - 34, Y(202) + 1.5, 160], [X(1252) + 34, Y(202) + 1.5, 160], [X(1252) + 34, Y(202) + 1.5, 70], [X(1252) - 34, Y(202) + 1.5, 70]], glass, WHITE, [X(1252), Y(222)]);
  for (const s of [-1, 1]) at(1252 + s * 25, 203).box("sheet", -9, 0, 62, 9, 5, 168);
  at(1252, 203).bar("woodDark", [-52, 4, 168], [52, 4, 168], 2);

  const picture = (u: number, v: number, w: number, h: number, z: number, crop: readonly [number, number, number, number]) => {
    at(u, v).box("woodDark", -w, 0, z - h, w, 4, z + h);
    map.quad([[X(u) - w + 5, Y(v) + 4.6, z + h - 5], [X(u) + w - 5, Y(v) + 4.6, z + h - 5], [X(u) + w - 5, Y(v) + 4.6, z - h + 5], [X(u) - w + 5, Y(v) + 4.6, z - h + 5]], [crop[0] / 2720, crop[1] / 1530, crop[2] / 2720, crop[1] / 1530, crop[2] / 2720, crop[3] / 1530, crop[0] / 2720, crop[3] / 1530], WHITE, [X(u), Y(v) + 30]);
  };
  const HILLS = [930, 196, 1000, 246] as const, LAKE = [1177, 672, 1238, 718] as const;
  picture(588, 422, 36, 26, 130, LAKE);
  picture(270, 613, 36, 26, 130, HILLS);
  picture(536, 613, 26, 20, 132, LAKE);

  // Game room.
  at(418, 214).box("woodLight", -72, -14, 30, 72, 18, 35).box("wood", -66, -10, 0, -58, 14, 30).box("wood", 58, -10, 0, 66, 14, 30).box("woodDark", -66, -10, 8, 66, 12, 12).box("black", -46, -8, 12, -10, 12, 20).box("steel", 8, -8, 12, 44, 12, 19);
  k.box("rubber", -36, -14, 35, 36, 16, 92, { slim: 1 }).face("glass", [-28, 16.8, 86], [16, 16.8, 86], [16, 16.8, 44], [-28, 16.8, 44], true, 1.5);
  for (const z of [48, 58]) k.ball("steel", 27, 16, z + 14, 3.4, 1, 6, 3);
  for (const [u, z] of [[332, 128], [332, 92], [518, 128], [518, 92]] as const) {
    at(u, 203).box("wood", -60, 0, z - 4, 60, 18, z);
    for (let i = 0; i < 4; i++) {
      const m = (["paintRed", "yellow", "leafDark", "steel", "coat", "pink"] as const)[(i * 2 + z + u) % 6], tx = -44 + i * 29;
      k.box(m, tx - 6, 4, z, tx + 6, 13, z + 14).ball(m, tx, 9, z + 19, 6.5, 1, 7, 4);
    }
  }
  at(547, 270).ball("red", 0, 0, 20, 42, 0.62, 12, 6).ball("red", 6, -14, 40, 24, 0.7, 10, 5);
  at(248, 293).box("steel", -38, -20, 0, 38, 20, 24, { top: "quilt" });
  for (const [px, py] of [[455, 240], [430, 238]]) at(px, py, 20).box("coatGrey", -11, -6, 0.5, 11, 6, 5, { slim: 2 });

  // Library.
  for (const u of [642, 724, 806]) f.bookcase(k, X(u), Y(202) + 16, 58, 14, 186, 5);
  at(660, 236);
  for (const s of [-9, 9]) k.bar("woodLight", [s, 0, 0], [s, -34, 168], 2.4);
  for (let i = 1; i < 9; i++) k.bar("woodLight", [-9, -i * 3.8, i * 18.6], [9, -i * 3.8, i * 18.6], 1.6);
  at(932, 216);
  f.desk(k);
  at(975, 214, 0, 52);
  f.deskLamp(k, 0, 0, 0);
  at(886, 212, 0, 52).tube("brass", 0, 0, 0, 8, 9, 3, 9).ball("water", 0, 0, 24, 16, 1, 12, 8).bar("brass", [0, 0, 6], [0, 0, 42], 1);
  at(925, 217, 8, 52).box("paper", -16, -10, 0, 16, 10, 2.4).box("plum", 30, -8, 0, 46, 8, 5);
  at(936, 238, 180);
  f.chair(k);
  at(934, 203).box("wood", -46, 0, 118, 46, 16, 122);
  at(916, 208, 0, 122);
  f.books(k, 11);
  at(960, 284, 90);
  f.sofa(k, 1);
  at(912, 293);
  f.table(k, 24, 14, 28, "woodLight", 2.5);
  at(912, 293, 0, 28).box("paper", -10, -7, 0, 10, 7, 2);
  at(634, 291);
  f.table(k, 44, 15, 32, "wood", 3);
  at(616, 291, 0, 32);
  f.vase(k);
  at(646, 291, 14, 32).box("leafDark", -12, -8, 0, 12, 8, 5);

  // Music room.
  at(1322, 228);
  for (const [a, b] of [[-26, 14], [26, 14], [0, -26]]) k.bar("wood", [a, b, 0], [0, -4, 142], 2.4);
  k.box("woodLight", -30, 2, 44, 30, 10, 49).box("sheet", -34, -1, 49, 34, 3, 112, { lean: [0, -8] });
  const cx = X(1322), cy = Y(228);
  map.quad([[cx - 30, cy - 4.4, 108], [cx + 30, cy - 4.4, 108], [cx + 30, cy + 3.6, 53], [cx - 30, cy + 3.6, 53]], [930 / 2720, 196 / 1530, 1000 / 2720, 196 / 1530, 1000 / 2720, 246 / 1530, 930 / 2720, 246 / 1530], WHITE, [cx, cy + 30]);
  at(1361, 254);
  f.table(k, 28, 18, 44, "wood", 3);
  for (const [a, m] of [[-14, "paintRed"], [0, "yellow"], [13, "leaf"]] as const) k.tube("pot", a, 0, 44, 54, 5, 5.5, 8, { lid: m }).bar("woodLight", [a, 0, 50], [a + 4, -3, 72], 0.9);
  at(1028, 281);
  f.dresser(k, 18, 30, 54);
  at(1028, 281, 0, 54);
  f.palm(k, 0.42);

  // Corridor and landing.
  for (const u of [314, 1285]) at(u, 422).box("brass", -4, 0, 122, 4, 5, 136).tube("shade", 0, 11, 134, 152, 12, 8, 10, { k: 1.9 });
  at(246, 436);
  f.palm(k, 0.92);
  at(294, 438);
  f.palm(k, 0.56);
  at(1320, 438);
  f.snake(k, 0.9);
  at(1364, 436);
  f.palm(k, 0.86);
  at(987, 580, 90);
  f.dresser(k, 112, 20, 62);
  at(987, 520, 90, 62);
  f.snake(k, 0.8);
  at(987, 552, 90, 62);
  f.snake(k, 0.4);
  at(987, 610, 90, 62).box("woodDark", -10, -3, 0, 10, 1, 24, { lean: [0, -4] });

  // Guest room.
  at(270, 655);
  f.bed(k);
  at(350, 624);
  f.nightstand(k);
  at(538, 628);
  f.dresser(k, 56, 18, 62);
  at(560, 628, 0, 62);
  f.vase(k);
  at(516, 624, 0, 62).box("woodDark", -9, -2, 0, 9, 1, 22, { lean: [0, -3] });

  // Home gym.
  at(1330, 628);
  for (const s of [-1, 1]) k.box("steel", s * 66 - 3, -14, 0, s * 66 + 3, 14, 82);
  for (const z of [26, 60]) {
    k.box("steel", -64, -8, z, 64, 8, z + 4);
    for (let i = 0; i < 4; i++) for (const d of [-9, 9]) k.wheel(-46 + i * 31, d, z + 13, 10, 7, "y", "coatGrey", "rubber");
  }
  at(1357, 716).ball("cream", 0, 0, 34, 35, 1, 14, 9);
  at(1244, 634, -28).bar("coat", [-30, 0, 10], [30, 0, 10], 9).box("rubber", -14, -10, 1, -10, 10, 20).box("rubber", 10, -10, 1, 14, 10, 20);
  at(1285, 692, -32).box("coat", -58, -22, 0.4, 58, 22, 2);

  // Telescope.
  at(928, 789);
  for (const [a, b] of [[-20, 8], [18, 10], [0, -16]]) k.bar("steel", [a, b, 0], [0, 0, 74], 1.8);
  k.tube("iron", 0, 0, 72, 82, 6, 5, 8).bar("paintCream", [-20, -12, 82], [22, 16, 112], 7).bar("black", [22, 16, 112], [30, 21, 118], 8).bar("steel", [-20, -12, 82], [-29, -18, 76], 3.4);

  // The living ones, asleep.
  const arcade = swap("arcade", 254, 222);
  arcade.box("black", -30, -30, 0, 30, 24, 66).box("rubber", -30, -30, 66, 30, 4, 150).box("coatGrey", -30, 4, 60, 30, 28, 70, { lean: [0, -4] }).box("paintRed", -31, -31, 0, -28, 25, 152).box("paintRed", 28, -31, 0, 31, 25, 152).box("coatGrey", -30, 0, 128, 30, 14, 150);
  arcade.face("glass", [-24, 4.6, 122], [24, 4.6, 122], [24, 6, 76], [-24, 6, 76], true, 1.5).bar("steel", [-14, 16, 68], [-14, 16, 80], 1.4).ball("paintRed", -14, 16, 82, 4, 1, 8, 4);
  for (const [a, m] of [[2, "yellow"], [11, "leaf"], [20, "paintRed"]] as const) arcade.tube(m, a, 16, 69, 72, 3, 3, 8);
  const piano = swap("piano", 1098, 218);
  piano.box("wood", -84, -20, 0, 84, 8, 112).box("woodLight", -88, -22, 112, 88, 12, 118).box("wood", -84, 8, 48, 84, 34, 58).box("sheet", -76, 10, 58, 76, 32, 61).box("woodDark", -84, 28, 0, -76, 34, 48).box("woodDark", 76, 28, 0, 84, 34, 48);
  for (let i = 0; i < 25; i++) if (i % 7 !== 2 && i % 7 !== 6) piano.box("black", -73 + i * 6, 10, 61, -70 + i * 6, 23, 63.4);
  piano.box("paper", -16, 8.6, 74, 16, 10, 98).box("wood", -30, 46, 30, 30, 66, 36, { top: "plum" });
  for (const a of [-26, 26]) for (const b of [49, 63]) piano.box("woodDark", a - 2.5, b - 2.5, 0, a + 2.5, b + 2.5, 30);
  const guitar = swap("guitar", 1194, 216);
  guitar.wheel(0, 0, 34, 21, 10, "y", "woodLight", "wood").wheel(0, -2, 62, 15, 10, "y", "woodLight", "wood").box("woodDark", -3, 3, 60, 3, 7, 116, { lean: [0, -4] }).box("wood", -5, -2, 114, 5, 4, 130).wheel(0, 0.6, 50, 6, 10, "y", "black", "woodDark").bar("iron", [-14, 6, 0], [0, -4, 24], 1.8).bar("iron", [14, 6, 0], [0, -4, 24], 1.8);
  const games = swap("games", 545, 216);
  (["yellow", "leaf", "coatGrey", "paintRed"] as const).forEach((m, i) => games.box(m, -32 + i * 2, -20 + i, i * 13, 32 - i * 3, 20 - i, i * 13 + 12.4));
  const mill = swap("treadmill", 1088, 636);
  mill.box("coatGrey", -34, -58, 4, 34, 62, 14).box("rubber", -26, -44, 14, 26, 60, 15.6).box("iron", -36, -60, 0, -28, 64, 18).box("iron", 28, -60, 0, 36, 64, 18);
  for (const s of [-1, 1]) mill.bar("steel", [s * 32, -52, 14], [s * 30, -44, 100], 3.4).bar("rubber", [s * 30, -44, 92], [s * 30, 4, 84], 2.8);
  mill.box("iron", -34, -52, 92, 34, -40, 118, { lean: [0, -5] }).face("glass", [-20, -42.6, 115], [20, -42.6, 115], [20, -39.4, 97], [-20, -39.4, 97], true, 1.4);
  return { floor, clean, facade, map, built, swaps };
}

/** Where the street lies when you look down from the balcony. */
export const BELOW: V3 = [up(800, 809).x - 1465, up(800, 809).y - 1120, -HIGH - 20];
export const LOFT_RECT = [UP.x, UP.y, UP.w, UP.h] as const;
