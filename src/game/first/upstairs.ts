/** The upper floor from inside: walls, a stairwell with real depth, furniture, and a balcony over the street. */

import { UP, up } from "../world";
import { opening } from "./house";
import * as f from "./furniture";
import { Batch, WHITE, type GL, type V3 } from "./gl";
import { Kit } from "./kit";
import { CUT, Mason, raise, type Room } from "./tiles";

const HIGH = 212;
/** In the units of the picture, like the walls you bump into. `face` is what each side looks like. */
type Look = "flower" | "plain" | "cream" | "siding";
type Wall = { at: readonly [u1: number, v1: number, u2: number, v2: number]; front?: Look; back?: Look; west?: Look; east?: Look };
const WALLS: Wall[] = [
  { at: [211, 186, 586, 202], front: "flower" }, { at: [598, 186, 1003, 202], front: "flower" }, { at: [1015, 186, 1389, 202], front: "plain" },
  { at: [586, 186, 598, 372], west: "flower", east: "flower" }, { at: [1003, 186, 1015, 372], west: "flower", east: "plain" },
  { at: [195, 186, 211, 378], east: "flower" }, { at: [195, 378, 211, 536], east: "cream" }, { at: [195, 536, 211, 762], east: "flower" },
  { at: [1389, 186, 1405, 378], west: "plain" }, { at: [1389, 378, 1405, 536], west: "cream" }, { at: [1389, 536, 1405, 762], west: "flower" },
  { at: [211, 372, 408, 384], front: "cream", back: "flower", east: "cream" }, { at: [482, 372, 763, 384], front: "cream", back: "flower", west: "cream", east: "cream" },
  { at: [837, 372, 1009, 384], front: "cream", back: "flower", west: "cream" }, { at: [1009, 372, 1118, 384], front: "cream", back: "plain", east: "cream" }, { at: [1192, 372, 1389, 384], front: "cream", back: "plain", west: "cream" },
  { at: [211, 530, 408, 542], front: "flower", back: "cream", east: "flower" }, { at: [482, 530, 586, 542], front: "flower", back: "cream", west: "flower" },
  { at: [1015, 530, 1118, 542], front: "flower", back: "cream", east: "flower" }, { at: [1192, 530, 1389, 542], front: "flower", back: "cream", west: "flower" },
  { at: [586, 530, 597, 677], west: "flower", east: "cream", front: "cream", back: "cream" }, { at: [586, 735, 597, 762], west: "flower", east: "cream", back: "cream" },
  { at: [1003, 530, 1015, 677], west: "cream", east: "flower", front: "cream", back: "cream" }, { at: [1003, 735, 1015, 762], west: "cream", east: "flower", back: "cream" },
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

const ROOMS: Record<Look, Room> = { flower: "bedroom", plain: "office", cream: "living", siding: "siding" };
export type Loft = { shell: Mason; roof: Mason; lid: Batch; hung: Batch; cap: Batch; panes: Batch; map: Batch; built: Batch; swaps: Record<string, Batch>; decor: f.Decor[] };

export function buildUpstairs(gl: GL): Loft {
  const shell = new Mason(gl), top = new Mason(gl), lid = new Batch(gl, true), hung = new Batch(gl, true), cap = new Batch(gl, true), panes = new Batch(gl, true), map = new Batch(gl, true), built = new Batch(gl, true);
  const swaps = Object.fromEntries(LOFT_SWAPS.map((id) => [id, new Batch(gl, true)]));
  const X = (u: number) => up(u, 0).x, Y = (v: number) => up(0, v).y;
  const lie = (x1: number, y1: number, x2: number, y2: number) => shell.floor("oak", x1, y1, x2, y2);
  // The floor goes around the stairwell.
  lie(X(195), Y(80), X(1405), HOLE.y);
  lie(X(195), HOLE.y, HOLE.x, HOLE.y2);
  lie(HOLE.x2, HOLE.y, X(1405), HOLE.y2);
  lie(X(195), HOLE.y2, X(1405), Y(762));
  lie(X(590), Y(762), X(1011), Y(812));

  for (const { at: [u1, v1, u2, v2], front, back, west, east } of WALLS) {
    const [x1, y1, x2, y2] = [X(u1), Y(v1), X(u2), Y(v2)];
    if (front) raise(shell, ROOMS[front], x1, y2, x2, y2, 0, HIGH);
    if (back) raise(shell, ROOMS[back], x2, y1, x1, y1, 0, HIGH);
    if (west) raise(shell, ROOMS[west], x1, y1, x1, y2, 0, HIGH);
    if (east) raise(shell, ROOMS[east], x2, y2, x2, y1, 0, HIGH);
  }

  const decor: f.Decor[] = [], real = (model: string, u: number, v: number, turn: number, h: number, spare: (k: Kit) => void, deep = 1) => {
    const b = new Batch(gl, true);
    spare(new Kit(b));
    decor.push({ model, x: X(u), y: Y(v), z: 0, h, turn: ((90 + turn) * Math.PI) / 180, deep, spare: b });
  };
  const k = new Kit(built), at = (u: number, v: number, turn = 0, z = 0, s = 1, kit = k) => kit.at(X(u), Y(v), turn, z, s), swap = (id: (typeof LOFT_SWAPS)[number], u: number, v: number, turn = 0) => at(u, v, turn, 0, 1, new Kit(swaps[id]));
  const over = new Kit(cap).at(0, 0);
  for (const b of LOFT_WALLS) over.face("black", [b.x1, b.y1, CUT], [b.x2, b.y1, CUT], [b.x2, b.y2, CUT], [b.x1, b.y2, CUT], false, 1.25);
  k.batch = lid;
  // A ceiling over everything but the balcony, beams, and a lamp in every room.
  k.at(0, 0);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 9; j++) {
    const a = X(200) + ((X(1400) - X(200)) * i) / 20, b = X(200) + ((X(1400) - X(200)) * (i + 1)) / 20, c = Y(200) + ((Y(762) - Y(200)) * j) / 9, d = Y(200) + ((Y(762) - Y(200)) * (j + 1)) / 9;
    k.face("paintCream", [a, c, HIGH], [b, c, HIGH], [b, d, HIGH], [a, d, HIGH], false, 0.8);
  }
  for (const v of [440, 478, 690]) k.box("woodDark", X(211), Y(v), HIGH - 9, X(1389), Y(v) + 9, HIGH);
  for (const p of LOFT_LAMPS) k.at(p.x, p.y).bar("iron", [0, 0, HIGH], [0, 0, 200], 0.8).tube("shade", 0, 0, 185, 202, 17, 8, 12, { k: 1.7 });
  // The roof you see from the balcony.
  k.at(0, 0);
  for (let i = 0; i < 16; i++) {
    const a = X(180) + ((X(1420) - X(180)) * i) / 16, b = X(180) + ((X(1420) - X(180)) * (i + 1)) / 16;
    for (let j = 0; j < 3; j++) top.quad("shingle", [[a, Y(740) - j * 70, 240 + j * 42], [b, Y(740) - j * 70, 240 + j * 42], [b, Y(784) - j * 70, 200 + j * 42], [a, Y(784) - j * 70, 200 + j * 42]], { from: [a, (3 - j) * 80] });
  }
  k.box("woodDark", X(180), Y(782), 194, X(1420), Y(785), 206);

  k.batch = built;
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
  k.batch = hung;
  // The way out to the balcony.
  k.at(0, 0).box("paintCream", X(745) - 6, Y(748), 0, X(745) + 3, Y(764), 170).box("paintCream", X(858) - 3, Y(748), 0, X(858) + 6, Y(764), 170).box("paintCream", X(745) - 6, Y(748), 162, X(858) + 6, Y(764), HIGH, { k: 0.96 });

  // Door frames.
  for (const [u1, v1, u2, v2, a, b] of [[408, 372, 482, 384, "cream", "flower"], [763, 372, 837, 384, "cream", "flower"], [1118, 372, 1192, 384, "cream", "plain"], [408, 530, 482, 542, "flower", "cream"], [1118, 530, 1192, 542, "flower", "cream"], [586, 677, 597, 735, "flower", "cream"], [1003, 677, 1015, 735, "cream", "flower"]] as [number, number, number, number, Look, Look][]) opening(shell, k.at(0, 0), X(u1), Y(v1), X(u2), Y(v2), ROOMS[a], ROOMS[b], 164, HIGH);

  // Windows.
  for (const u of [398, 1202]) f.windowIn(k, panes, X(u), Y(750), 58, 58, 102, 180);
  f.windowIn(k, panes, X(211), Y(454), 60, 40, 100, 270);
  f.windowIn(k, panes, X(1389), Y(454), 60, 40, 100, 90);
  f.windowIn(k, panes, X(1252), Y(202), 64, 36, 96, 0);
  k.batch = built;
  // Rugs.
  at(418, 266);
  f.rug(k, 116, 44, "navy", "gold", "red");
  at(736, 274);
  f.rug(k, 180, 52, "red", "navy", "gold");
  at(800, 457);
  f.rug(k, 200, 37, "plum", "gold", "navy");
  at(372, 662);
  f.roundRug(k, 114, 68);
  at(1284, 268);
  f.roundRug(k, 72, 42);

  const picture = (u: number, v: number, w: number, h: number, z: number, crop: readonly [number, number, number, number]) => {
    k.batch = hung;
    at(u, v).box("woodDark", -w, 0, z - h, w, 4, z + h);
    k.batch = built;
    map.quad([[X(u) - w + 5, Y(v) + 4.6, z + h - 5], [X(u) + w - 5, Y(v) + 4.6, z + h - 5], [X(u) + w - 5, Y(v) + 4.6, z - h + 5], [X(u) - w + 5, Y(v) + 4.6, z - h + 5]], [crop[0] / 2720, crop[1] / 1530, crop[2] / 2720, crop[1] / 1530, crop[2] / 2720, crop[3] / 1530, crop[0] / 2720, crop[3] / 1530], WHITE, [X(u), Y(v) + 30]);
  };
  const HILLS = [930, 196, 1000, 246] as const, LAKE = [1177, 672, 1238, 718] as const;
  picture(588, 384, 36, 26, 130, LAKE);
  picture(270, 542, 36, 26, 130, HILLS);
  picture(536, 542, 26, 20, 132, LAKE);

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
  for (const u of [642, 724, 806]) real("bookcase", u, 216, 0, 196, (k) => f.bookcase(k, X(u), Y(202) + 16, 58, 14, 186, 5), 0.6);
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
  for (const u of [314, 1285]) at(u, 384).box("brass", -4, 0, 122, 4, 5, 136).tube("shade", 0, 11, 134, 152, 12, 8, 10, { k: 1.9 });
  at(246, 398);
  f.palm(k, 0.92);
  at(294, 400);
  f.palm(k, 0.56);
  at(1320, 400);
  f.snake(k, 0.9);
  at(1364, 398);
  f.palm(k, 0.86);
  at(987, 580, 90);
  f.dresser(k, 112, 20, 62);
  at(987, 520, 90, 62);
  f.snake(k, 0.8);
  at(987, 552, 90, 62);
  f.snake(k, 0.4);
  at(987, 610, 90, 62).box("woodDark", -10, -3, 0, 10, 1, 24, { lean: [0, -4] });

  // Guest room.
  real("bed", 270, 589, 0, 108, (k) => f.bed(k.at(X(270), Y(584))));
  at(350, 553);
  f.nightstand(k);
  at(538, 557);
  f.dresser(k, 56, 18, 62);
  at(560, 557, 0, 62);
  f.vase(k);
  at(516, 553, 0, 62).box("woodDark", -9, -2, 0, 9, 1, 22, { lean: [0, -3] });

  // Home gym.
  at(1330, 557);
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
  return { shell, roof: top, lid, hung, cap, panes, map, built, swaps, decor };
}

/** Where the street lies when you look down from the balcony. */
export const BELOW: V3 = [up(800, 809).x - 1465, up(800, 809).y - 1120, -HIGH - 20];
export const LOFT_RECT = [UP.x, UP.y, UP.w, UP.h] as const;
