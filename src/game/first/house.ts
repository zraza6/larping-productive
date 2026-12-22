/** The building itself: walls with a face for every room, ceilings, a second storey, a roof, and where the furniture stands. */

import { H, W, up } from "../world";
import * as f from "./furniture";
import { Batch, WHITE, type GL, type RGBA, type V3 } from "./gl";
import { Kit, type Material } from "./kit";
import { LOFT_WALLS } from "./upstairs";

/** Clean pieces of wall in the picture of the empty house, in world pixels. */
const STYLES = {
  living: [890, 643, 1280, 792], bath: [1430, 158, 1600, 336], office: [1650, 158, 2035, 336], bedroom: [882, 158, 1036, 336], garage: [2090, 250, 2590, 414], kitchen: [1840, 643, 2035, 792],
} as const;
type Style = keyof typeof STYLES | "siding";
/** A front that shows the clean picture as it is, windows included: which rows of it. */
type Rows = readonly [number, number];
type Wall = { x1: number; y1: number; x2: number; y2: number; h?: number; front?: Rows | Style; back?: Style; west?: Style; east?: Style };

export const CEILING = 212;
const GARAGE = 184;
const EAVES = 424;

const WALLS: Wall[] = [
  { x1: 878, y1: 300, x2: 1290, y2: 345, front: [158, 336], back: "siding" }, { x1: 1302, y1: 300, x2: 1628, y2: 345, front: [158, 336], back: "siding" }, { x1: 1640, y1: 300, x2: 2048, y2: 345, front: [158, 336], back: "siding" },
  { x1: 2062, y1: 370, x2: 2632, y2: 415, h: GARAGE, front: [250, 414], back: "siding" },
  { x1: 856, y1: 300, x2: 878, y2: 622, east: "bedroom", west: "siding", back: "siding" }, { x1: 856, y1: 622, x2: 878, y2: 1085, east: "living", west: "siding", front: "siding" },
  { x1: 1286, y1: 300, x2: 1306, y2: 540, west: "bedroom", east: "bath", front: "bedroom" }, { x1: 1624, y1: 300, x2: 1642, y2: 552, west: "bath", east: "office", front: "office" },
  { x1: 2044, y1: 300, x2: 2062, y2: 545, west: "office", east: "garage", front: "office" }, { x1: 2044, y1: 612, x2: 2062, y2: 1085, west: "kitchen", east: "garage", back: "office", front: "siding" },
  { x1: 1306, y1: 438, x2: 1418, y2: 552, front: "living", back: "bath", east: "bath", west: "bath" }, { x1: 1508, y1: 438, x2: 1624, y2: 552, front: "living", back: "bath", east: "bath", west: "bath" },
  { x1: 878, y1: 622, x2: 1290, y2: 795, front: [643, 792], back: "bedroom" }, { x1: 1286, y1: 610, x2: 1306, y2: 855, west: "living", east: "living", front: "living", back: "bedroom" },
  { x1: 1306, y1: 622, x2: 1408, y2: 634, front: "living", back: "living" }, { x1: 1306, y1: 634, x2: 1320, y2: 800, east: "living", front: "living" }, { x1: 1394, y1: 622, x2: 1408, y2: 800, east: "living", west: "living", front: "living" }, { x1: 1524, y1: 622, x2: 1628, y2: 800, front: [643, 792], back: "living", west: "living" },
  { x1: 1620, y1: 610, x2: 1640, y2: 855, west: "living", east: "kitchen", front: "living", back: "office" }, { x1: 1640, y1: 622, x2: 2062, y2: 800, front: [643, 792], back: "office" },
  { x1: 1288, y1: 930, x2: 1418, y2: 1055, back: "living", west: "living", east: "living" }, { x1: 1508, y1: 930, x2: 1640, y2: 1055, back: "living", west: "living", east: "living" },
  { x1: 856, y1: 1055, x2: 1290, y2: 1085, back: "living" }, { x1: 1640, y1: 1055, x2: 2062, y2: 1085, back: "kitchen" },
  { x1: 1290, y1: 1055, x2: 1396, y2: 1070, front: "siding", east: "siding" }, { x1: 1535, y1: 1055, x2: 1640, y2: 1070, front: "siding", west: "siding" },
  { x1: 2612, y1: 370, x2: 2632, y2: 1042, h: GARAGE, west: "garage", east: "siding" }, { x1: 2062, y1: 848, x2: 2174, y2: 1042, h: GARAGE, front: "siding", back: "garage", east: "siding" },
  { x1: 2516, y1: 848, x2: 2632, y2: 1042, h: GARAGE, front: "siding", back: "garage", west: "siding" },
];

/** Things that come alive some nights. Then their living version stands there instead. */
export const SWAPS = ["tv", "playlist", "read", "outfit", "dinner", "laundry", "mail", "grill", "plants", "mow", "vacuum"] as const;
export type Swap = (typeof SWAPS)[number];
/** Where a living object stands in the rooms with a third dimension. */
export const STAND: Record<string, { x: number; y: number; z: number; size: number; shape: "puff" | "slab"; thick: number; turn: number }> = {
  tv: { x: 1088, y: 812, z: 50, size: 112, shape: "slab", thick: 0.09, turn: 0 }, nap: { x: 962, y: 378, z: 20, size: 92, shape: "puff", thick: 0.26, turn: 0 }, plan: { x: 1866, y: 366, z: 52, size: 54, shape: "slab", thick: 0.09, turn: 0 },
  read: { x: 1986, y: 436, z: 0, size: 112, shape: "puff", thick: 0.3, turn: 30 }, outfit: { x: 1230, y: 366, z: 0, size: 178, shape: "slab", thick: 0.12, turn: 0 }, screws: { x: 2335, y: 434, z: 50, size: 52, shape: "puff", thick: 0.3, turn: 0 },
  playlist: { x: 1212, y: 814, z: 48, size: 54, shape: "slab", thick: 0.16, turn: 0 }, carrots: { x: 640, y: 300, z: 10, size: 84, shape: "puff", thick: 0.2, turn: 0 }, mow: { x: 700, y: 640, z: 0, size: 98, shape: "puff", thick: 0.3, turn: 0 },
  vacuum: { x: 1268, y: 886, z: 0, size: 104, shape: "puff", thick: 0.16, turn: 0 }, dishes: { x: 1762, y: 822, z: 61, size: 62, shape: "puff", thick: 0.42, turn: 0 }, laundry: { x: 2584, y: 634, z: 0, size: 82, shape: "puff", thick: 0.36, turn: 90 },
  mail: { x: 1601, y: 1312, z: 0, size: 114, shape: "slab", thick: 0.12, turn: 0 }, dinner: { x: 2006, y: 824, z: 0, size: 162, shape: "slab", thick: 0.13, turn: 0 }, grill: { x: 562, y: 422, z: 0, size: 138, shape: "slab", thick: 0.2, turn: 0 },
  plants: { x: 1246, y: 1020, z: 0, size: 100, shape: "puff", thick: 0.26, turn: 180 },
  arcade: { ...up(254, 224), z: 0, size: 152, shape: "puff", thick: 0.3, turn: 0 }, piano: { ...up(1098, 224), z: 0, size: 156, shape: "slab", thick: 0.24, turn: 0 }, guitar: { ...up(1194, 218), z: 0, size: 122, shape: "slab", thick: 0.12, turn: 0 },
  games: { ...up(545, 216), z: 0, size: 78, shape: "puff", thick: 0.5, turn: 0 }, treadmill: { ...up(1088, 640), z: 0, size: 134, shape: "slab", thick: 0.4, turn: 0 },
};

export type House = { clean: Batch; map: Batch; facade: Batch; built: Batch; swaps: Record<Swap, Batch> };

/** Builds everything once. After that it is a handful of draw calls. */
export function buildHouse(gl: GL): House {
  const clean = new Batch(gl, true), map = new Batch(gl, true), facade = new Batch(gl, true), built = new Batch(gl, true);
  const swaps = Object.fromEntries(SWAPS.map((id) => [id, new Batch(gl, true)])) as Record<Swap, Batch>;
  const shade = (k: number): RGBA => [k, k, k, 1];

  /** A wall from a to b in one style, in pieces, so the light can fall off along it. */
  const wall = (ax: number, ay: number, bx: number, by: number, z0: number, z1: number, style: Style, k: number, nx: number, ny: number) => {
    const len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(len / 110)), w = len / n;
    for (let i = 0; i < n; i++) {
      const s = i / n, e = (i + 1) / n, x1 = ax + (bx - ax) * s, y1 = ay + (by - ay) * s, x2 = ax + (bx - ax) * e, y2 = ay + (by - ay) * e;
      const p: [V3, V3, V3, V3] = [[x1, y1, z1], [x2, y2, z1], [x2, y2, z0], [x1, y1, z0]], lit = [x1 + nx * 30, y1 + ny * 30, x2 + nx * 30, y2 + ny * 30];
      if (style === "siding") {
        const u1 = 0.02, u2 = u1 + Math.min(0.055, w / 2000), up = z0 > 10;
        facade.quad(p, [u1, 0.07, u2, 0.07, u2, up ? 0.86 : 0.99, u1, up ? 0.86 : 0.99], shade(k), lit);
      } else {
        const [sx1, sy1, sx2, sy2] = STYLES[style], room = sx2 - sx1 - w, u1 = (sx1 + (room > 0 ? (i * w) % room : 0)) / W, u2 = u1 + Math.min(w, sx2 - sx1) / W;
        clean.quad(p, [u1, sy1 / H, u2, sy1 / H, u2, sy2 / H, u1, sy2 / H], shade(k), lit);
      }
    }
  };
  for (const b of WALLS) {
    const { x1, y1, x2, y2 } = b, h = b.h ?? CEILING;
    if (Array.isArray(b.front)) {
      const n = Math.ceil((x2 - x1) / 110), [r1, r2] = b.front as unknown as Rows;
      for (let i = 0; i < n; i++) {
        const a = x1 + ((x2 - x1) * i) / n, c = x1 + ((x2 - x1) * (i + 1)) / n;
        clean.quad([[a, y2, h], [c, y2, h], [c, y2, 0], [a, y2, 0]], [a / W, r1 / H, c / W, r1 / H, c / W, r2 / H, a / W, r2 / H], WHITE, [a, y2 + 30, c, y2 + 30]);
      }
    } else if (b.front) wall(x1, y2, x2, y2, 0, h, b.front as Style, 0.98, 0, 1);
    if (b.back) wall(x2, y1, x1, y1, 0, h, b.back, 0.9, 0, -1);
    if (b.west) wall(x1, y1, x1, y2, 0, h, b.west, 0.86, -1, 0);
    if (b.east) wall(x2, y2, x2, y1, 0, h, b.east, 0.9, 1, 0);
  }

  const k = new Kit(built), put = (x: number, y: number, turn = 0, z = 0, s = 1) => k.at(x, y, turn, z, s), swap = (id: Swap, x: number, y: number, turn = 0, z = 0) => new Kit(swaps[id]).at(x, y, turn, z);

  // Ceilings, in squares, with a hole for the stairs.
  const ceiling = (x1: number, y1: number, x2: number, y2: number, z: number, m: Material = "paintCream") => {
    put(0, 0);
    const nx = Math.ceil((x2 - x1) / 90), ny = Math.ceil((y2 - y1) / 90);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = x1 + ((x2 - x1) * i) / nx, b = x1 + ((x2 - x1) * (i + 1)) / nx, c = y1 + ((y2 - y1) * j) / ny, d = y1 + ((y2 - y1) * (j + 1)) / ny;
      k.face(m, [a, c, z], [b, c, z], [b, d, z], [a, d, z], false, 0.8);
    }
  };
  for (const [a, b, c, d] of [[878, 345, 2046, 622], [878, 795, 1306, 1056], [1408, 610, 1524, 1056], [1306, 800, 1408, 1056], [1524, 800, 2046, 1056]]) ceiling(a, b, c, d, CEILING);
  ceiling(2062, 415, 2612, 1042, GARAGE, "creamDark");
  // Beams, and a lamp in every room.
  put(0, 0);
  for (const y of [470, 600]) k.box("woodDark", 878, y, CEILING - 9, 1286, y + 9, CEILING).box("woodDark", 1642, y, CEILING - 9, 2044, y + 9, CEILING);
  for (const y of [880, 980]) k.box("woodDark", 878, y, CEILING - 9, 1286, y + 9, CEILING).box("woodDark", 1642, y, CEILING - 9, 2044, y + 9, CEILING);
  for (const [x, y] of [[1090, 520], [1465, 480], [1880, 560], [1090, 930], [1465, 760], [1840, 984]]) put(x, y).bar("iron", [0, 0, CEILING], [0, 0, 200], 0.8).tube("shade", 0, 0, 185, 202, 17, 8, 12, { k: 1.7 });
  for (const x of [2220, 2480]) put(x, 640).box("steel", -40, -6, GARAGE - 9, 40, 6, GARAGE - 4).box("shade", -36, -4, GARAGE - 13, 36, 4, GARAGE - 9, { k: 1.9 });

  // Bedroom.
  put(962, 408);
  f.bed(k);
  put(1077, 363);
  f.nightstand(k);
  const wardrobe = swap("outfit", 1230, 361);
  wardrobe.box("wood", -52, -14, 6, 52, 14, 164).box("woodDark", -54, -15, 0, 54, 14, 6).box("woodDark", -56, -15, 164, 56, 17, 174);
  for (const s of [-1, 1]) wardrobe.box("woodLight", s > 0 ? 2 : -49, 13.5, 14, s > 0 ? 49 : -2, 16, 158).ball("brass", s * 6, 18, 84, 2.6, 1, 6, 3);
  put(1266, 500, 90);
  f.dresser(k, 34, 18, 66);
  put(1047, 610);
  f.table(k, 62, 10, 26, "woodLight", 3);
  put(908, 594);
  f.palm(k, 0.56);

  // Bathroom.
  put(1465, 364);
  f.sink(k);
  put(1366, 366);
  f.toilet(k);
  put(1580, 391);
  f.tub(k);
  put(1328, 424).box("woodLight", -18, -11, 0, 18, 11, 34).tube("sheet", -6, 0, 34, 46, 7, 7, 9).tube("china", 9, 2, 34, 44, 4, 4, 8);
  put(1500, 416).box("sheet", -26, -17, 0.4, 26, 17, 2);

  // Your desk.
  put(1814, 368);
  f.desk(k);
  put(1806, 368, 0, 52);
  f.computer(k);
  put(1742, 362, 0, 52);
  f.deskLamp(k, 0, 0, 0);
  put(1888, 360, 0, 52);
  k.tube("pot", 4, 0, 0, 10, 4, 5, 8).bar("yellow", [3, 0, 8], [1, 0, 18], 0.8).bar("paintRed", [5, 1, 8], [7, 1, 19], 0.8);
  put(1764, 374, 0, 52).box("paper", -9, -7, 0, 9, 7, 1.4);
  put(1852, 432, 200);
  f.officeChair(k);
  f.bookcase(k, 1979, 360, 57, 14, 186, 5);
  f.sofa(swap("read", 1986, 436, 30), 1);
  put(1664, 466, 270);
  f.dresser(k, 62, 18, 64);
  put(1664, 436, 270, 64);
  f.vase(k);
  put(1676, 384);
  f.palm(k, 0.56);

  // Living room.
  put(1088, 814);
  k.box("wood", -76, -14, 6, 76, 15, 46).box("woodDark", -74, -12, 0, 74, 12, 6).box("woodLight", -78, -16, 46, 78, 17, 50).box("black", -26, 14.5, 12, 26, 15.4, 40);
  for (const s of [-1, 1]) k.box("woodLight", s > 0 ? 30 : -72, 14.5, 10, s > 0 ? 72 : -30, 16.5, 42).ball("brass", s * 36, 18, 27, 2, 1, 6, 3);
  f.television(swap("tv", 1088, 812, 0, 50));
  f.bookcase(k, 1226, 814, 50, 14, 44, 1);
  f.radio(swap("playlist", 1212, 814, 0, 48));
  put(1256, 814, 0, 48);
  f.snake(k, 0.42);
  put(914, 826);
  f.floorLamp(k);
  put(976, 818);
  f.nightstand(k, false);
  put(976, 818, 0, 46).box("woodDark", -8, -2, 0, 8, 1, 20, { lean: [0, -4] });
  put(913, 920, 270);
  f.sofa(k, 2);
  put(916, 896, 285, 38);
  f.cushion(k, "red");
  put(1092, 1018, 180);
  f.sofa(k, 3);
  put(1150, 1022, 165, 38);
  f.cushion(k, "red");
  put(1032, 1022, 195, 38);
  f.cushion(k, "leafDark");
  put(1091, 938);
  f.table(k, 58, 24, 26, "woodLight", 3.5);
  put(1070, 936, 18, 26).box("plum", -10, -7, 0, 10, 7, 3).box("paper", -9, -6, 3, 9, 6, 4.4);
  put(1112, 940, 0, 26).tube("china", 0, 0, 0, 1.4, 8, 8, 10).tube("china", 0, 0, 1.4, 9, 4, 5, 9, { lid: "soil" });
  put(964, 1026);
  f.nightstand(k);
  put(906, 1024);
  f.palm(k, 0.6);
  f.palm(swap("plants", 1246, 1020), 0.68);

  // The stairs, in their own narrow shaft that ends in light.
  put(1357, 728);
  stairs(k);
  put(0, 0).box("woodDark", 1318, 794, 160, 1396, 803, 170).box("woodDark", 1316, 794, 0, 1323, 803, 170).box("woodDark", 1391, 794, 0, 1398, 803, 170);
  clean.quad([[1318, 800, CEILING], [1396, 800, CEILING], [1396, 800, 168], [1318, 800, 168]], [900 / W, 650 / H, 978 / W, 650 / H, 978 / W, 694 / H, 900 / W, 694 / H], WHITE, [1318, 830, 1396, 830]);
  k.face("shade", [1320, 634, 372], [1394, 634, 372], [1394, 634, CEILING - 8], [1320, 634, CEILING - 8], false, 1.35).face("paintCream", [1320, 634, 372], [1394, 634, 372], [1394, 792, 372], [1320, 792, 372], false, 1.1);
  for (const x of [1320, 1394]) k.face("cream", [x, 634, 372], [x, 800, 372], [x, 800, CEILING - 6], [x, 634, CEILING - 6], false, 1);
  put(1574, 814);
  f.table(k, 44, 12, 60, "woodLight", 3);
  put(1590, 814, 0, 60);
  f.vase(k);
  put(1552, 814, 0, 60).box("clay", -8, -5, 0, 8, 5, 7);
  put(1465, 1000).box("coat", -40, -22, 0.4, 40, 22, 2);

  // Kitchen.
  put(1742, 823);
  f.counter(k, 101);
  put(1877, 823);
  f.stove(k);
  put(1941, 823);
  f.counter(k, 31);
  put(1762, 822, 0, 0);
  f.kitchenSink(k);
  put(1877, 802);
  f.hood(k);
  put(1678, 812).box("woodLight", -34, -10, 112, 34, 16, 176).box("wood", -31, 15.5, 116, -1.5, 18, 172).box("wood", 1.5, 15.5, 116, 31, 18, 172).ball("brass", -5, 19.5, 124, 1.8, 1, 6, 3).ball("brass", 5, 19.5, 124, 1.8, 1, 6, 3);
  put(1664, 822, 0, 61).tube("steel", 0, 0, 0, 20, 9, 8, 10).box("rubber", 9, -2, 4, 14, 2, 17);
  put(1700, 818, 0, 61);
  for (let i = 0; i < 4; i++) k.tube("china", -9 + i * 6, 0, 1, 19, 8.5, 8.5, 9, { k: 0.94 + i * 0.03 });
  put(1948, 814, 0, 61).box("woodDark", -7, -6, 0, 7, 6, 15, { lean: [0, -3] }).bar("iron", [-3, -3, 14], [-3, -6, 23], 1).bar("iron", [3, -3, 14], [3, -6, 21], 1);
  f.fridge(swap("dinner", 2006, 822));
  put(1838, 984);
  f.table(k, 80, 23, 48);
  put(1838, 984, 0, 48).box("sheet", -26, -14, 0, 26, 14, 0.8);
  f.vase(k);
  for (const [x, y, t] of [[1800, 936, 0], [1876, 936, 0], [1800, 1031, 180], [1876, 1031, 180], [1735, 984, 270], [1941, 984, 90]]) {
    put(x, y, t);
    f.chair(k);
  }
  put(2023, 1002, 90);
  f.dresser(k, 50, 18, 60);
  put(2023, 980, 90, 60).tube("steel", 0, 0, 0, 24, 8, 8, 10, { lid: "wood" }).tube("steel", 20, 0, 0, 17, 7, 7, 10, { lid: "wood" });
  put(1664, 1026);
  f.snake(k, 0.8);
  put(1664, 862).tube("steel", 0, 0, 0, 34, 11, 13, 11, { lid: "iron" });

  // Garage.
  put(2334, 436);
  f.workbench(k);
  put(2522, 438);
  f.shelfUnit(k, 76, 15, 160, 4);
  put(2088, 762, 270);
  f.shelfUnit(k, 74, 16, 108, 3);
  for (const y of [494, 562]) {
    put(2580, y, 90);
    f.washer(k);
  }
  f.basket(swap("laundry", 2582, 632));
  put(2592, 738);
  f.bike(k);
  put(2428, 850);
  f.car(k);
  put(2209, 432).tube("steel", 0, 0, 0, 30, 12, 15, 11, { lid: "soil" });
  put(2084, 424);
  for (let i = 0; i < 3; i++) k.bar("woodLight", [i * 9 - 8, 14, 0], [i * 7 - 10, -4, 130], 3);
  // Tools and jars on the garage wall.
  put(2164, 415);
  for (const z of [64, 108]) {
    k.box("wood", -58, 0, z, 58, 15, z + 4);
    for (let i = 0; i < 6; i++) k.tube((["paintRed", "steel", "clay", "pot", "brass", "binGreen"] as const)[(i + z) % 6], -46 + i * 18, 7, z + 4, z + 20 + ((i * 5) % 8), 6.5, 6.5, 9);
  }
  put(2334, 415).box("creamDark", -88, 0, 84, 88, 3, 156);
  for (let i = 0; i < 8; i++) k.bar(i % 2 ? "woodLight" : "steel", [-72 + i * 20, 5, 100], [-72 + i * 20, 5, 134 + (i % 3) * 6], 1.6).box("iron", -78 + i * 20, 3, 132 + (i % 3) * 6, -66 + i * 20, 8, 140 + (i % 3) * 6);

  // The garden.
  put(640, 252);
  f.vegetables(k);
  put(246, 486);
  f.oak(k);
  put(760, 404);
  f.dogHouse(k);
  f.grill(swap("grill", 562, 416));
  f.mower(swap("mow", 700, 632, 200));
  f.vacuum(swap("vacuum", 1268, 884, 30));
  put(818, 806);
  f.bush(k, 34);
  put(818, 884);
  f.bush(k, 28, true);
  put(820, 984, 90);
  f.tulips(k, 44);
  f.mailbox(swap("mail", 1601, 1312));
  for (const y of [1064, 1132]) {
    put(2103, y, 270);
    f.bin(k, y > 1100 ? "binGreen" : "coat");
  }
  for (const [x, kind, r] of [[902, "roses", 30], [990, "tulips", 40], [1100, "tulips", 40], [1212, "bush", 36], [1326, "roses", 26], [1600, "roses", 26], [1692, "bush", 36], [1796, "tulips", 40], [1900, "tulips", 40], [2010, "roses", 30]] as const) {
    put(x, 1152);
    if (kind === "tulips") f.tulips(k, r);
    else f.bush(k, r, kind === "roses");
  }
  put(2586, 1074);
  f.bush(k, 28);
  // Stones around the flower beds.
  for (const [a, b] of [[858, 1384], [1548, 2056]]) for (let x = a; x < b; x += 23) put(x + 11, 1204).box("stone", -11, -6, 0, 11, 6, 9 + ((x * 7) % 4), { slim: 2 });

  picture(964, 345, 38, 28, 122);
  picture(1206, 795, 34, 26, 120);
  picture(1572, 800, 18, 20, 118);
  put(1720, 345).box("wood", -52, 0, 118, 52, 16, 122);
  put(1676, 353, 0, 122);
  f.books(k, 9);
  put(1752, 353, 0, 122).box("woodDark", -10, -2, 0, 10, 1, 24);
  put(1846, 345).box("paper", -14, 0, 112, 12, 1.6, 146).box("paper", 20, 0, 104, 44, 1.6, 136);
  // Bathroom mirror frame, lamps and towel.
  put(1464, 345).box("wood", -40, 0, 66, -34, 5, 160).box("wood", 34, 0, 66, 40, 5, 160).box("wood", -40, 0, 156, 40, 5, 162).box("wood", -40, 0, 62, 40, 6, 68);
  for (const x of [-22, 0, 22]) k.ball("shade", x, 7, 174, 7, 1, 8, 4);
  put(1580, 345).bar("brass", [-32, 8, 126], [32, 8, 126], 1.6).box("sheet", -22, 5, 84, 20, 11, 127);

  /** The front of the house, both storeys, and the sides. */
  const front = (a: number, b: number, z0: number, z1: number, y: number, n: number) => {
    const m = n * 4;
    for (let i = 0; i < m; i++) {
      const x1 = a + ((b - a) * i) / m, x2 = a + ((b - a) * (i + 1)) / m, u1 = (i % 4) / 4, u2 = u1 + 0.25, low = z0 < 10;
      facade.quad([[x1, y, z1], [x2, y, z1], [x2, y, z0], [x1, y, z0]], [u1, 0, u2, 0, u2, low ? 1 : 0.88, u1, low ? 1 : 0.88], WHITE, [x1, y + 45, x2, y + 45]);
    }
  };
  front(856, 1290, 0, CEILING, 1085, 1);
  front(1640, 2062, 0, CEILING, 1085, 1);
  front(856, 2062, CEILING, EAVES, 1085, 3);
  wall(856, 300, 856, 1085, CEILING, EAVES, "siding", 0.86, -1, 0);
  wall(2062, 1085, 2062, 300, CEILING, EAVES, "siding", 0.9, 1, 0);
  wall(2062, 300, 856, 300, CEILING, EAVES, "siding", 0.86, 0, -1);
  const pane = [191 / 1400, 191 / 600, 313 / 1400, 191 / 600, 313 / 1400, 411 / 600, 191 / 1400, 411 / 600] as const;
  for (const x of WINDOWS.south) facade.quad([[x + 38, 1054, 156], [x - 38, 1054, 156], [x - 38, 1054, 56], [x + 38, 1054, 56]], pane, WHITE, [x, 1020]);
  for (const y of WINDOWS.west) {
    facade.quad([[879, y + 38, 160], [879, y - 38, 160], [879, y - 38, 60], [879, y + 38, 60]], pane, WHITE, [910, y]);
    for (const z of [60, 272]) facade.quad([[855, y - 38, z + 100], [855, y + 38, z + 100], [855, y + 38, z], [855, y - 38, z]], pane, WHITE, [820, y]);
  }
  put(0, 0);
  // Window boards, so a window is more than a sticker.
  for (const x of WINDOWS.south) k.box("paintCream", x - 43, 1048, 50, x + 43, 1056, 55).box("paintCream", x - 43, 1050, 156, x + 43, 1056, 161);
  for (const y of WINDOWS.west) k.box("paintCream", 877, y - 43, 54, 886, y + 43, 59).box("paintCream", 877, y - 43, 160, 883, y + 43, 165);

  // Roofs.
  const roof = (x1: number, y1: number, x2: number, y2: number, z: number, top: number) => {
    const mid = (y1 + y2) / 2, nx = Math.ceil((x2 - x1) / 80), nz = 5;
    put(0, 0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const s of [-1, 1]) {
      const a = x1 + ((x2 - x1) * i) / nx, b = x1 + ((x2 - x1) * (i + 1)) / nx, q = (t: number) => [s > 0 ? y2 + (mid - y2) * t : y1 + (mid - y1) * t, z + (top - z) * t] as const, [ya, za] = q((j + 1) / nz), [yb, zb] = q(j / nz);
      k.face("shingle", [a, ya, za], [b, ya, za], [b, yb, zb], [a, yb, zb], false, s > 0 ? 1.04 : 0.8);
    }
    for (const x of [x1 + 34, x2 - 34]) k.face("creamDark", [x, mid, top - 14], [x, mid, top - 14], [x, y2 - 34, z + 6], [x, y1 + 34, z + 6], true, 0.92);
    k.box("woodDark", x1, y2 - 3, z - 8, x2, y2 + 4, z + 4).box("woodDark", x1, y1 - 4, z - 8, x2, y1 + 3, z + 4).box("woodDark", x1 + 4, mid - 7, top - 4, x2 - 4, mid + 7, top + 5);
  };
  roof(816, 262, 2102, 1123, EAVES, 640);
  roof(2050, 336, 2672, 1078, GARAGE + 4, 318);
  put(1240, 560).box("brick", -30, -24, 440, 30, 24, 690).box("stone", -35, -29, 690, 35, 29, 702).box("black", -14, -10, 702, 14, 10, 703);

  // Porch: roof on two posts, rails, steps, and a front door that stands open.
  const white: Material = "paintCream";
  put(0, 0).box("shingle", 1282, 1062, 176, 1650, 1208, 190, { slim: 6 }).box("woodDark", 1282, 1062, 170, 1650, 1206, 176);
  for (const x of [1300, 1390, 1528, 1620]) k.box(white, x, 1188, 0, x + 12, 1200, 171);
  for (const [a, b] of [[1312, 1390], [1540, 1620]]) {
    k.box(white, a, 1191, 52, b, 1197, 58).box(white, a, 1191, 8, b, 1197, 13);
    for (let x = a + 6; x < b - 4; x += 15) k.box(white, x, 1192, 12, x + 5, 1196, 53);
  }
  k.box("woodDark", 1396, 1056, 150, 1535, 1070, CEILING).box(white, 1390, 1052, 0, 1398, 1072, 154).box(white, 1533, 1052, 0, 1541, 1072, 154).box(white, 1390, 1052, 150, 1541, 1072, 156);
  put(1398, 1054).box("paintRed", 0, -92, 2, 5, -4, 148).ball("brass", 8, -84, 72, 3.4, 1, 7, 4);
  // The garage door is rolled up.
  put(0, 0).box(white, 2174, 1032, 150, 2516, 1042, GARAGE).box("steel", 2174, 1014, 160, 2516, 1032, GARAGE - 2);

  // Fences.
  const pickets = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(len / 20), dx = (x2 - x1) / n, dy = (y2 - y1) / n, flat = Math.abs(dx) > Math.abs(dy);
    put(0, 0);
    for (let i = 0; i <= n; i++) {
      const x = x1 + dx * i, y = y1 + dy * i, tall = i % 8 === 0 ? 74 : 64, w = i % 8 === 0 ? 5 : 6, t = i % 8 === 0 ? 5 : 1.6;
      k.box(white, x - (flat ? w : t), y - (flat ? t : w), 0, x + (flat ? w : t), y + (flat ? t : w), tall);
    }
    for (const z of [18, 44]) k.box(white, Math.min(x1, x2) - (flat ? 0 : 1), Math.min(y1, y2) - (flat ? 1 : 0) - (flat ? 2 : 0), z, Math.max(x1, x2) + (flat ? 0 : 1), Math.max(y1, y2) + (flat ? -1 : 0), z + 6);
  };
  pickets(56, 136, 836, 136);
  pickets(56, 136, 56, 1114);
  pickets(836, 136, 836, 320);
  pickets(56, 1114, 402, 1114);
  pickets(468, 1114, 850, 1114);

  function picture(x: number, y: number, w: number, h: number, z: number) {
    put(x, y).box("woodDark", -w, 0, z - h, w, 4, z + h);
    const r = { 964: [930, 196, 1000, 246], 1206: [1177, 672, 1238, 718], 1572: [1541, 682, 1570, 716] }[x]!;
    map.quad([[x - w + 5, y + 4.6, z + h - 5], [x + w - 5, y + 4.6, z + h - 5], [x + w - 5, y + 4.6, z - h + 5], [x - w + 5, y + 4.6, z - h + 5]], [r[0] / W, r[1] / H, r[2] / W, r[1] / H, r[2] / W, r[3] / H, r[0] / W, r[3] / H], WHITE, [x, y + 30]);
  }
  return { clean, map, facade, built, swaps };
}


/** Steep, wooden, and the reason nobody carries a piano upstairs. */
function stairs(k: Kit) {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const y = 60 - i * 11.4, z = ((i + 1) * CEILING) / n;
    k.box("woodLight", -34, y - 13, z - 5, 34, y + 2, z).box("creamDark", -32, y - 12, z - CEILING / n, 32, y - 10, z - 5);
  }
  for (const s of [-1, 1]) {
    k.bar("woodDark", [s * 36, 62, 6], [s * 36, -62, CEILING - 4], 4).bar("wood", [s * 36, 62, 66], [s * 36, -20, CEILING - 6], 2.4).box("wood", s * 36 - 4, 58, 0, s * 36 + 4, 66, 78);
    for (let i = 1; i < 7; i++) k.bar("paintCream", [s * 36, 62 - i * 12, 8 + i * 19.5], [s * 36, 62 - i * 12, 64 + i * 21], 1.2);
  }
}

export const WINDOWS = { south: [1010, 1170, 1740, 1930], west: [505, 870] };
/** The bathroom mirror, for real. */
export const MIRROR = { x1: 1430, x2: 1498, z1: 68, z2: 156, y: 346.2 };

/** What the camera and the speech bubbles cannot see through. */
export function blocked(x1: number, y1: number, x2: number, y2: number): number {
  let best = 1;
  for (const b of y1 > 1580 ? LOFT_WALLS : WALLS) {
    let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, lo, hi] of [[x1, x2 - x1, b.x1 - 6, b.x2 + 6], [y1, y2 - y1, b.y1 - 6, b.y2 + 6]]) {
      if (Math.abs(d) < 1e-6) {
        if (o < lo || o > hi) hit = false;
        continue;
      }
      const a = (lo - o) / d, c = (hi - o) / d;
      t0 = Math.max(t0, Math.min(a, c));
      t1 = Math.min(t1, Math.max(a, c));
    }
    if (hit && t0 < t1) best = Math.min(best, t0);
  }
  return best;
}
/** Under a ceiling? */
export const indoors = (x: number, y: number) => (x > 878 && x < 2046 && y > 345 && y < 1056) || (x > 2062 && x < 2612 && y > 415 && y < 1042);
