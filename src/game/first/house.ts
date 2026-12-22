/** The building itself: walls with a face for every room, ceilings, a second storey, a roof, and where the furniture stands. */

import { H, W, up } from "../world";
import * as f from "./furniture";
import { Batch, WHITE, type GL } from "./gl";
import { Kit, type Material } from "./kit";
import { CUT, Mason, raise, type Room } from "./tiles";
import { LOFT_WALLS } from "./upstairs";

type Wall = { x1: number; y1: number; x2: number; y2: number; h?: number; front?: Room; back?: Room; west?: Room; east?: Room };

export const CEILING = 212;
const GARAGE = 184;
const EAVES = 424;

export const WALLS: Wall[] = [
  { x1: 878, y1: 300, x2: 1290, y2: 345, front: "bedroom", back: "siding" }, { x1: 1304, y1: 300, x2: 1622, y2: 345, front: "bath", back: "siding" }, { x1: 1640, y1: 300, x2: 2048, y2: 345, front: "office", back: "siding" },
  { x1: 2062, y1: 370, x2: 2632, y2: 415, h: GARAGE, front: "garage", back: "siding" },
  { x1: 856, y1: 300, x2: 878, y2: 622, east: "bedroom", west: "siding", back: "siding" }, { x1: 856, y1: 622, x2: 878, y2: 1085, east: "living", west: "siding", front: "siding" },
  { x1: 1286, y1: 300, x2: 1306, y2: 518, west: "bedroom", east: "bath", front: "bedroom" }, { x1: 1620, y1: 300, x2: 1642, y2: 518, west: "bath", east: "office", front: "office" },
  { x1: 2044, y1: 300, x2: 2062, y2: 520, west: "office", east: "garage", front: "office" }, { x1: 2044, y1: 624, x2: 2062, y2: 747, west: "office", east: "garage", back: "office" }, { x1: 2044, y1: 747, x2: 2062, y2: 1085, west: "kitchen", east: "garage", front: "siding" },
  { x1: 1306, y1: 500, x2: 1418, y2: 518, front: "living", back: "bath", east: "bath" }, { x1: 1508, y1: 500, x2: 1622, y2: 518, front: "living", back: "bath", west: "bath" },
  { x1: 878, y1: 738, x2: 1288, y2: 756, front: "living", back: "bedroom" }, { x1: 1640, y1: 738, x2: 2046, y2: 756, front: "kitchen", back: "office" },
  { x1: 1286, y1: 610, x2: 1306, y2: 747, west: "bedroom", east: "living", back: "bedroom" }, { x1: 1286, y1: 747, x2: 1306, y2: 845, west: "living", east: "living", front: "living" },
  { x1: 1306, y1: 622, x2: 1408, y2: 634, front: "living", back: "living" }, { x1: 1306, y1: 634, x2: 1320, y2: 800, east: "living", front: "living" }, { x1: 1394, y1: 622, x2: 1408, y2: 800, east: "living", west: "living", front: "living" },
  { x1: 1620, y1: 610, x2: 1642, y2: 747, west: "living", east: "office", back: "office" }, { x1: 1620, y1: 747, x2: 1642, y2: 845, west: "living", east: "kitchen", front: "living" },
  { x1: 856, y1: 1055, x2: 1290, y2: 1085, back: "living" }, { x1: 1640, y1: 1055, x2: 2062, y2: 1085, back: "kitchen" },
  { x1: 1290, y1: 1055, x2: 1396, y2: 1070, front: "siding", east: "siding", back: "living" }, { x1: 1535, y1: 1055, x2: 1640, y2: 1070, front: "siding", west: "siding", back: "living" },
  { x1: 2612, y1: 370, x2: 2632, y2: 1042, h: GARAGE, west: "garage", east: "siding" }, { x1: 2062, y1: 1022, x2: 2174, y2: 1042, h: GARAGE, front: "siding", back: "garage", east: "siding" },
  { x1: 2516, y1: 1022, x2: 2632, y2: 1042, h: GARAGE, front: "siding", back: "garage", west: "siding" },
];

/** Doorways: where they are, what the wall above them looks like on each side, and how high they are. */
const OPENINGS: [number, number, number, number, Room, Room, number][] = [
  [1286, 512, 1306, 610, "bedroom", "living", 164], [1620, 512, 1642, 610, "living", "office", 164], [2044, 520, 2062, 624, "office", "garage", 164], [1418, 500, 1508, 518, "living", "bath", 164],
  [1286, 845, 1306, 1055, "living", "living", 178], [1620, 845, 1642, 1055, "living", "kitchen", 178],
];
/** The wall above a doorway and the wood around it. `a` is the side to the west or south, `b` the one to the east or north. */
export function opening(shell: Mason, k: Kit, x1: number, y1: number, x2: number, y2: number, a: Room, b: Room, top: number, ceiling: number) {
  if (x2 - x1 < y2 - y1) {
    raise(shell, a, x1, y1, x1, y2, top, ceiling);
    raise(shell, b, x2, y2, x2, y1, top, ceiling);
    k.box("woodDark", x1 - 4, y1 - 3, 0, x2 + 4, y1 + 9, top + 8).box("woodDark", x1 - 4, y2 - 5, 0, x2 + 4, y2 + 3, top + 8).box("woodDark", x1 - 4, y1 - 3, top - 2, x2 + 4, y2 + 3, top + 8);
  } else {
    raise(shell, a, x1, y2, x2, y2, top, ceiling);
    raise(shell, b, x2, y1, x1, y1, top, ceiling);
    k.box("woodDark", x1 - 3, y1 - 4, 0, x1 + 5, y2 + 4, top + 8).box("woodDark", x2 - 5, y1 - 4, 0, x2 + 3, y2 + 4, top + 8).box("woodDark", x1 - 3, y1 - 4, top - 2, x2 + 3, y2 + 4, top + 8);
  }
}

/** Things that come alive some nights. Then their living version stands there instead. */
export const SWAPS = ["tv", "playlist", "read", "outfit", "dinner", "laundry", "mail", "grill", "plants", "mow", "vacuum"] as const;
export type Swap = (typeof SWAPS)[number];
/** Where a living object stands in the rooms with a third dimension. */
export const STAND: Record<string, { x: number; y: number; z: number; size: number; shape: "puff" | "slab"; thick: number; turn: number; tall: number }> = {
  tv: { x: 1088, y: 773, z: 50, size: 112, shape: "slab", thick: 0.09, turn: 0, tall: 100 }, nap: { x: 962, y: 408, z: 34, size: 92, shape: "puff", thick: 0.26, turn: 0, tall: 74 }, plan: { x: 1862, y: 392, z: 72, size: 54, shape: "slab", thick: 0.09, turn: 0, tall: 58 },
  read: { x: 1986, y: 436, z: 0, size: 112, shape: "puff", thick: 0.3, turn: 30, tall: 94 }, outfit: { x: 1230, y: 366, z: 0, size: 178, shape: "slab", thick: 0.12, turn: 0, tall: 172 }, screws: { x: 2335, y: 434, z: 50, size: 52, shape: "puff", thick: 0.3, turn: 0, tall: 52 },
  playlist: { x: 1212, y: 775, z: 48, size: 54, shape: "slab", thick: 0.16, turn: 0, tall: 60 }, carrots: { x: 640, y: 300, z: 10, size: 84, shape: "puff", thick: 0.2, turn: 0, tall: 76 }, mow: { x: 700, y: 640, z: 0, size: 98, shape: "puff", thick: 0.3, turn: 0, tall: 84 },
  vacuum: { x: 1252, y: 704, z: 0, size: 104, shape: "puff", thick: 0.16, turn: 0, tall: 108 }, dishes: { x: 1762, y: 778, z: 61, size: 62, shape: "puff", thick: 0.42, turn: 0, tall: 60 }, laundry: { x: 2584, y: 634, z: 0, size: 82, shape: "puff", thick: 0.36, turn: 90, tall: 82 },
  mail: { x: 1601, y: 1312, z: 0, size: 114, shape: "slab", thick: 0.12, turn: 0, tall: 112 }, dinner: { x: 2006, y: 780, z: 0, size: 162, shape: "slab", thick: 0.13, turn: 0, tall: 160 }, grill: { x: 562, y: 422, z: 0, size: 138, shape: "slab", thick: 0.2, turn: 0, tall: 110 },
  plants: { x: 1246, y: 1020, z: 0, size: 100, shape: "puff", thick: 0.26, turn: 180, tall: 92 },
  arcade: { ...up(254, 224), z: 0, size: 152, shape: "puff", thick: 0.3, turn: 0, tall: 158 }, piano: { ...up(1098, 224), z: 0, size: 156, shape: "slab", thick: 0.24, turn: 0, tall: 146 }, guitar: { ...up(1194, 218), z: 0, size: 122, shape: "slab", thick: 0.12, turn: 0, tall: 116 },
  games: { ...up(545, 216), z: 0, size: 78, shape: "puff", thick: 0.5, turn: 0, tall: 84 }, treadmill: { ...up(1088, 640), z: 0, size: 134, shape: "slab", thick: 0.4, turn: 0, tall: 124 },
};

export type House = { ground: Mason; shell: Mason; roof: Mason; lid: Batch; hung: Batch; cap: Batch; panes: Batch; map: Batch; built: Batch; swaps: Record<Swap, Batch>; decor: f.Decor[] };

/** Builds everything once. After that it is a handful of draw calls. */
export function buildHouse(gl: GL): House {
  const ground = new Mason(gl), shell = new Mason(gl), top = new Mason(gl), lid = new Batch(gl, true), hung = new Batch(gl, true), cap = new Batch(gl, true), panes = new Batch(gl, true), map = new Batch(gl, true), built = new Batch(gl, true);
  const swaps = Object.fromEntries(SWAPS.map((id) => [id, new Batch(gl, true)])) as Record<Swap, Batch>;
  for (const b of WALLS) {
    const { x1, y1, x2, y2 } = b, h = b.h ?? CEILING;
    if (b.front) raise(shell, b.front, x1, y2, x2, y2, 0, h);
    if (b.back) raise(shell, b.back, x2, y1, x1, y1, 0, h);
    if (b.west) raise(shell, b.west, x1, y1, x1, y2, 0, h);
    if (b.east) raise(shell, b.east, x2, y2, x2, y1, 0, h);
  }
  // Every opening gets a lintel and a wooden frame, so no wall simply stops.
  const frames = new Kit(hung).at(0, 0);
  for (const [x1, y1, x2, y2, a, b, top] of OPENINGS) opening(shell, frames, x1, y1, x2, y2, a, b, top, CEILING);
  // Floors, from the lawn to the asphalt.
  ground.floor("grass", -3000, -2600, 5700, 1346, -0.5);
  ground.floor("grass", -3000, 1716, 5700, 4200, -0.5);
  ground.floor("paving", -3000, 1346, 5700, 1424);
  ground.floor("asphalt", -3000, 1424, 5700, 1640);
  ground.floor("paving", -3000, 1640, 5700, 1716);
  ground.floor("paving", 1396, 1070, 1535, 1346, 0.1);
  ground.floor("concrete", 2174, 1042, 2516, 1346, 0.1);
  ground.floor("oak", 856, 300, 2062, 1085, 0.1);
  ground.floor("bath", 1306, 300, 1628, 508, 0.4);
  ground.floor("check", 1630, 747, 2046, 1056, 0.4);
  ground.floor("concrete", 2062, 370, 2632, 1042, 0.1);

  const k = new Kit(built), put = (x: number, y: number, turn = 0, z = 0, s = 1) => k.at(x, y, turn, z, s), decor: f.Decor[] = [], real = (model: string, x: number, y: number, turn: number, h: number, spare: (k: Kit) => void, o: { z?: number; deep?: number } = {}) => {
    const b = new Batch(gl, true);
    spare(new Kit(b));
    decor.push({ model, x, y, z: o.z ?? 0, h, turn: ((90 + turn) * Math.PI) / 180, deep: o.deep ?? 1, spare: b });
  }, swap = (id: Swap, x: number, y: number, turn = 0, z = 0) => new Kit(swaps[id]).at(x, y, turn, z);

  const over = new Kit(cap).at(0, 0);
  for (const b of WALLS) over.face("black", [b.x1, b.y1, CUT], [b.x2, b.y1, CUT], [b.x2, b.y2, CUT], [b.x1, b.y2, CUT], false, 1.25);
  k.batch = lid;
  // Ceilings, in squares, with a hole for the stairs.
  const ceiling = (x1: number, y1: number, x2: number, y2: number, z: number, m: Material = "paintCream") => {
    put(0, 0);
    const nx = Math.ceil((x2 - x1) / 90), ny = Math.ceil((y2 - y1) / 90);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = x1 + ((x2 - x1) * i) / nx, b = x1 + ((x2 - x1) * (i + 1)) / nx, c = y1 + ((y2 - y1) * j) / ny, d = y1 + ((y2 - y1) * (j + 1)) / ny;
      k.face(m, [a, c, z], [b, c, z], [b, d, z], [a, d, z], false, 0.8);
    }
  };
  for (const [a, b, c, d] of [[878, 345, 2046, 622], [878, 622, 1306, 1056], [1306, 800, 1408, 1056], [1408, 622, 2046, 1056]]) ceiling(a, b, c, d, CEILING);
  ceiling(2062, 415, 2612, 1042, GARAGE, "creamDark");
  // Beams, and a lamp in every room.
  put(0, 0);
  for (const y of [470, 600]) k.box("woodDark", 878, y, CEILING - 9, 1286, y + 9, CEILING).box("woodDark", 1642, y, CEILING - 9, 2044, y + 9, CEILING);
  for (const y of [880, 980]) k.box("woodDark", 878, y, CEILING - 9, 1286, y + 9, CEILING).box("woodDark", 1642, y, CEILING - 9, 2044, y + 9, CEILING);
  for (const [x, y] of [[1090, 520], [1465, 480], [1880, 560], [1090, 930], [1465, 760], [1840, 984]]) put(x, y).bar("iron", [0, 0, CEILING], [0, 0, 200], 0.8).tube("shade", 0, 0, 185, 202, 17, 8, 12, { k: 1.7 });
  for (const x of [2220, 2480]) put(x, 640).box("steel", -40, -6, GARAGE - 9, 40, 6, GARAGE - 4).box("shade", -36, -4, GARAGE - 13, 36, 4, GARAGE - 9, { k: 1.9 });

  k.batch = built;
  // Bedroom.
  real("bed", 962, 422, 0, 104, (k) => f.bed(k.at(962, 408)));
  put(1077, 363);
  f.nightstand(k);
  const wardrobe = swap("outfit", 1230, 361);
  wardrobe.box("wood", -52, -14, 6, 52, 14, 164).box("woodDark", -54, -15, 0, 54, 14, 6).box("woodDark", -56, -15, 164, 56, 17, 174);
  for (const s of [-1, 1]) wardrobe.box("woodLight", s > 0 ? 2 : -49, 13.5, 14, s > 0 ? 49 : -2, 16, 158).ball("brass", s * 6, 18, 84, 2.6, 1, 6, 3);
  put(1266, 500, 90);
  f.dresser(k, 34, 18, 66);
  put(1010, 450);
  f.rug(k, 100, 62, "red", "navy", "gold");
  put(1047, 724);
  f.table(k, 62, 10, 26, "woodLight", 3);
  put(908, 710);
  f.palm(k, 0.56);

  // Bathroom.
  put(1465, 364);
  f.sink(k);
  real("toilet", 1364, 374, 0, 74, (k) => f.toilet(k.at(1366, 366)));
  real("tub", 1590, 400, 90, 60, (k) => f.tub(k.at(1580, 391)));
  put(1328, 424).box("woodLight", -18, -11, 0, 18, 11, 34).tube("sheet", -6, 0, 34, 46, 7, 7, 9).tube("china", 9, 2, 34, 44, 4, 4, 8);
  put(1500, 416).box("sheet", -26, -17, 0.4, 26, 17, 2);

  // Your desk.
  real("desk", 1814, 385, 0, 120, (k) => {
    f.desk(k.at(1814, 368));
    f.computer(k.at(1806, 368, 0, 52));
    f.deskLamp(k.at(1742, 362, 0, 52), 0, 0, 0);
  });
  put(1888, 360, 0, 52);
  k.tube("pot", 4, 0, 0, 10, 4, 5, 8).bar("yellow", [3, 0, 8], [1, 0, 18], 0.8).bar("paintRed", [5, 1, 8], [7, 1, 19], 0.8);
  put(1764, 374, 0, 52).box("paper", -9, -7, 0, 9, 7, 1.4);
  put(1950, 520);
  f.rug(k, 80, 48, "plum", "gold", "navy");
  put(1852, 432, 200);
  f.officeChair(k);
  real("bookcase", 1979, 366, 0, 192, (k) => f.bookcase(k, 1979, 360, 57, 14, 186, 5), { deep: 0.6 });
  f.sofa(swap("read", 1986, 436, 30), 1);
  put(1664, 466, 270);
  f.dresser(k, 62, 18, 64);
  put(1664, 436, 270, 64);
  f.vase(k);
  put(1676, 384);
  f.palm(k, 0.56);

  // Living room.
  put(1088, 775);
  k.box("wood", -76, -14, 6, 76, 15, 46).box("woodDark", -74, -12, 0, 74, 12, 6).box("woodLight", -78, -16, 46, 78, 17, 50).box("black", -26, 14.5, 12, 26, 15.4, 40);
  for (const s of [-1, 1]) k.box("woodLight", s > 0 ? 30 : -72, 14.5, 10, s > 0 ? 72 : -30, 16.5, 42).ball("brass", s * 36, 18, 27, 2, 1, 6, 3);
  f.television(swap("tv", 1088, 773, 0, 50));
  f.bookcase(k, 1226, 775, 50, 14, 44, 1);
  f.radio(swap("playlist", 1212, 775, 0, 48));
  put(1256, 775, 0, 48);
  f.snake(k, 0.42);
  put(914, 787);
  f.floorLamp(k);
  put(976, 779);
  f.nightstand(k, false);
  put(976, 779, 0, 46).box("woodDark", -8, -2, 0, 8, 1, 20, { lean: [0, -4] });
  real("sofa", 916, 912, 270, 72, (k) => f.sofa(k.at(913, 920, 270), 2));
  real("sofa", 1092, 1014, 180, 78, (k) => f.sofa(k.at(1092, 1018, 180), 3));
  put(1091, 942);
  f.roundRug(k, 158, 98);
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
  k.batch = hung;
  put(1357, 728);
  stairs(k);
  put(0, 0).box("woodDark", 1318, 794, 160, 1396, 803, 170).box("woodDark", 1316, 794, 0, 1323, 803, 170).box("woodDark", 1391, 794, 0, 1398, 803, 170);
  raise(shell, "living", 1318, 800, 1396, 800, 168, CEILING);
  k.face("shade", [1320, 634, 372], [1394, 634, 372], [1394, 634, CEILING - 8], [1320, 634, CEILING - 8], false, 1.35).face("paintCream", [1320, 634, 372], [1394, 634, 372], [1394, 792, 372], [1320, 792, 372], false, 1.1);
  for (const x of [1320, 1394]) k.face("cream", [x, 634, 372], [x, 800, 372], [x, 800, CEILING - 6], [x, 634, CEILING - 6], false, 1);
  k.batch = built;
  put(1604, 772, 90);
  f.table(k, 40, 12, 60, "woodLight", 3);
  put(1604, 790, 0, 60);
  f.vase(k);
  put(1604, 752, 0, 60).box("clay", -5, -8, 0, 5, 8, 7);
  put(1592, 1026);
  f.palm(k, 0.72);
  put(1465, 1000).box("coat", -40, -22, 0.4, 40, 22, 2);

  // Kitchen.
  put(1742, 779);
  f.counter(k, 101);
  real("stove", 1877, 789, 0, 78, (k) => f.stove(k.at(1877, 779)), { deep: 0.9 });
  put(1941, 779);
  f.counter(k, 31);
  put(1762, 778, 0, 0);
  f.kitchenSink(k);
  k.batch = hung;
  put(1877, 758);
  f.hood(k);
  put(1678, 768).box("woodLight", -34, -10, 112, 34, 16, 176).box("wood", -31, 15.5, 116, -1.5, 18, 172).box("wood", 1.5, 15.5, 116, 31, 18, 172).ball("brass", -5, 19.5, 124, 1.8, 1, 6, 3).ball("brass", 5, 19.5, 124, 1.8, 1, 6, 3);
  k.batch = built;
  put(1664, 778, 0, 61).tube("steel", 0, 0, 0, 20, 9, 8, 10).box("rubber", 9, -2, 4, 14, 2, 17);
  put(1700, 774, 0, 61);
  for (let i = 0; i < 4; i++) k.tube("china", -9 + i * 6, 0, 1, 19, 8.5, 8.5, 9, { k: 0.94 + i * 0.03 });
  put(1948, 770, 0, 61).box("woodDark", -7, -6, 0, 7, 6, 15, { lean: [0, -3] }).bar("iron", [-3, -3, 14], [-3, -6, 23], 1).bar("iron", [3, -3, 14], [3, -6, 21], 1);
  f.fridge(swap("dinner", 2006, 778));
  real("table", 1838, 984, 0, 104, (k) => {
    f.table(k.at(1838, 984), 80, 23, 48);
    for (const [x, y, t] of [[1800, 936, 0], [1876, 936, 0], [1800, 1031, 180], [1876, 1031, 180]]) f.chair(k.at(x, y, t));
  });
  put(2023, 1002, 90);
  f.dresser(k, 50, 18, 60);
  put(2016, 1004, 60, 60).tube("iron", 0, 0, 0, 4, 4, 4, 8).bar("iron", [-10, 0, 4], [8, 0, 4], 3.4).bar("clay", [8, 0, 4], [15, 0, 4], 5).ball("shade", 17, 0, 4, 4.4, 1, 8, 5);
  put(2023, 972, 90, 60).tube("steel", 0, 0, 0, 24, 8, 8, 10, { lid: "wood" }).tube("steel", 20, 0, 0, 17, 7, 7, 10, { lid: "wood" });
  put(1664, 1026);
  f.snake(k, 0.8);
  put(1664, 818).tube("steel", 0, 0, 0, 34, 11, 13, 11, { lid: "iron" });

  // Garage.
  put(2334, 436);
  f.workbench(k);
  put(2522, 438);
  f.shelfUnit(k, 76, 15, 160, 4);
  put(2088, 762, 270);
  f.shelfUnit(k, 74, 16, 108, 3);
  real("washers", 2582, 528, 90, 112, (k) => {
    for (const y of [494, 562]) f.washer(k.at(2580, y, 90));
  });
  f.basket(swap("laundry", 2582, 632));
  put(2592, 738);
  f.bike(k);
  put(2209, 432).tube("steel", 0, 0, 0, 30, 12, 15, 11, { lid: "soil" });
  put(2084, 424);
  for (let i = 0; i < 3; i++) k.bar("woodLight", [i * 9 - 8, 14, 0], [i * 7 - 10, -4, 130], 3);
  k.batch = hung;
  // Tools and jars on the garage wall.
  put(2164, 415);
  for (const z of [64, 108]) {
    k.box("wood", -58, 0, z, 58, 15, z + 4);
    for (let i = 0; i < 6; i++) k.tube((["paintRed", "steel", "clay", "pot", "brass", "binGreen"] as const)[(i + z) % 6], -46 + i * 18, 7, z + 4, z + 20 + ((i * 5) % 8), 6.5, 6.5, 9);
  }
  put(2334, 415).box("creamDark", -88, 0, 84, 88, 3, 156);
  for (let i = 0; i < 8; i++) k.bar(i % 2 ? "woodLight" : "steel", [-72 + i * 20, 5, 100], [-72 + i * 20, 5, 134 + (i % 3) * 6], 1.6).box("iron", -78 + i * 20, 3, 132 + (i % 3) * 6, -66 + i * 20, 8, 140 + (i % 3) * 6);

  k.batch = built;
  // The garden.
  put(640, 252);
  f.vegetables(k);
  real("oak", 246, 480, 0, 350, (k) => f.oak(k.at(246, 486)));
  real("doghouse", 760, 404, 0, 88, (k) => f.dogHouse(k.at(760, 404)));
  f.grill(swap("grill", 562, 416));
  f.mower(swap("mow", 700, 632, 200));
  f.vacuum(swap("vacuum", 1252, 704, -40));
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

  k.batch = hung;
  picture(964, 345, 38, 28, 122);
  picture(1206, 756, 34, 26, 120);
  put(1720, 345).box("wood", -52, 0, 118, 52, 16, 122);
  put(1676, 353, 0, 122);
  f.books(k, 9);
  put(1752, 353, 0, 122).box("woodDark", -10, -2, 0, 10, 1, 24);
  put(1846, 345).box("paper", -14, 0, 112, 12, 1.6, 146).box("paper", 20, 0, 104, 44, 1.6, 136);
  // Bathroom mirror frame, lamps and towel.
  put(1464, 345).box("wood", -40, 0, 66, -34, 5, 160).box("wood", 34, 0, 66, 40, 5, 160).box("wood", -40, 0, 156, 40, 5, 162).box("wood", -40, 0, 62, 40, 6, 68);
  for (const x of [-22, 0, 22]) k.ball("shade", x, 7, 174, 7, 1, 8, 4);
  put(1580, 345).bar("brass", [-32, 8, 126], [32, 8, 126], 1.6).box("sheet", -22, 5, 84, 20, 11, 127);

  // The outside: white boards, and a window for every room.
  raise(shell, "siding", 856, 1085, 1290, 1085, 0, CEILING);
  raise(shell, "siding", 1640, 1085, 2062, 1085, 0, CEILING);
  raise(top, "siding", 856, 1085, 2062, 1085, CEILING, EAVES);
  raise(top, "siding", 856, 300, 856, 1085, CEILING, EAVES);
  raise(top, "siding", 2062, 1085, 2062, 300, CEILING, EAVES);
  raise(top, "siding", 2062, 300, 856, 300, CEILING, EAVES);
  for (const x of [1000, 1168, 1746, 1930]) f.windowIn(k, panes, x, 1085, 66, 34, 96, 0, true);
  for (const x of [960, 1130, 1300, 1465, 1630, 1800, 1970]) f.windowIn(k, panes, x, 1085, 272, 34, 100, 0, true);
  for (const y of WINDOWS.west) for (const z of [62, 272]) f.windowIn(k, panes, 856, y, z, 36, 98, 90, true);
  for (const x of WINDOWS.south) f.windowIn(k, panes, x, 1055, 60, 40, 98, 180);
  for (const y of WINDOWS.west) f.windowIn(k, panes, 878, y, 62, 40, 98, 270);
  put(0, 0).box("paintCream", 852, 1080, 0, 862, 1091, EAVES).box("paintCream", 2056, 1080, 0, 2066, 1091, EAVES).box("paintCream", 856, 1084, CEILING - 5, 2062, 1091, CEILING + 5).box("paintCream", 856, 1084, EAVES - 14, 2062, 1093, EAVES);
  k.batch = built;
  // The street at night.
  for (const x of [300, 1120, 1940, 2690]) {
    put(x, 1364);
    f.streetLamp(k);
    put(x + 410, 1702);
    f.streetLamp(k);
  }
  put(0, 0);
  for (let x = -2000; x < 4700; x += 160) k.box("sheet", x, 1530, 0, x + 84, 1537, 0.5);
  for (const y of [1420, 1638]) for (let x = -1400; x < 4200; x += 200) k.box("stone", x, y, 0, x + 199, y + 8, 5);
  for (const [x, y] of [[436, 1128], [428, 1168], [440, 1208], [430, 1250], [438, 1292], [430, 1330]]) put(x, y).tube("stone", 0, 0, 0, 1.6, 22, 21, 9);

  // Roofs.
  k.batch = lid;
  const roof = (x1: number, y1: number, x2: number, y2: number, z: number, peak: number) => {
    const mid = (y1 + y2) / 2, nx = Math.ceil((x2 - x1) / 80), nz = 5;
    put(0, 0);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const s of [-1, 1]) {
      const a = x1 + ((x2 - x1) * i) / nx, b = x1 + ((x2 - x1) * (i + 1)) / nx, q = (t: number) => [s > 0 ? y2 + (mid - y2) * t : y1 + (mid - y1) * t, z + (peak - z) * t] as const, [ya, za] = q((j + 1) / nz), [yb, zb] = q(j / nz);
      top.quad("shingle", [[a, ya, za], [b, ya, za], [b, yb, zb], [a, yb, zb]], { from: [a, (1 - (j + 1) / nz) * 420] });
    }
    for (const x of [x1 + 34, x2 - 34]) k.face("creamDark", [x, mid, peak - 14], [x, mid, peak - 14], [x, y2 - 34, z + 6], [x, y1 + 34, z + 6], true, 0.92);
    k.box("woodDark", x1, y2 - 3, z - 8, x2, y2 + 4, z + 4).box("woodDark", x1, y1 - 4, z - 8, x2, y1 + 3, z + 4).box("woodDark", x1 + 4, mid - 7, peak - 4, x2 - 4, mid + 7, peak + 5);
  };
  roof(816, 262, 2102, 1123, EAVES, 640);
  roof(2050, 336, 2672, 1078, GARAGE + 4, 318);
  k.batch = lid;
  put(1240, 560).box("brick", -30, -24, 440, 30, 24, 690).box("stone", -35, -29, 690, 35, 29, 702).box("black", -14, -10, 702, 14, 10, 703);

  put(0, 0);
  k.batch = built;
  for (const [x, y] of [[1290, 1077], [1640, 1077]]) k.box("paintCream", x - 7, y - 8, 0, x + 7, y + 11, CEILING);
  k.batch = lid;
  // Porch: roof on two posts, rails, steps, and a front door that stands open.
  const white: Material = "paintCream";
  put(0, 0).box("shingle", 1282, 1062, 176, 1650, 1208, 190, { slim: 6 }).box("woodDark", 1282, 1062, 170, 1650, 1206, 176);
  k.batch = hung;
  for (const x of [1300, 1390, 1528, 1620]) k.box(white, x, 1188, 0, x + 12, 1200, 171);
  for (const [a, b] of [[1312, 1390], [1540, 1620]]) {
    k.box(white, a, 1191, 52, b, 1197, 58).box(white, a, 1191, 8, b, 1197, 13);
    for (let x = a + 6; x < b - 4; x += 15) k.box(white, x, 1192, 12, x + 5, 1196, 53);
  }
  k.box("woodDark", 1396, 1056, 150, 1535, 1070, CEILING).box(white, 1390, 1052, 0, 1398, 1072, 154).box(white, 1533, 1052, 0, 1541, 1072, 154).box(white, 1390, 1052, 150, 1541, 1072, 156);
  put(1392, 1050).box("paintRed", -88, -6, 2, 0, -1, 148).ball("brass", -80, -9, 72, 3.4, 1, 7, 4);
  // The garage door is rolled up.
  k.batch = lid;
  put(0, 0).box(white, 2174, 1032, 150, 2516, 1042, GARAGE).box("steel", 2174, 1014, 160, 2516, 1032, GARAGE - 2);

  k.batch = built;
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
  return { ground, shell, roof: top, lid, hung, cap, panes, map, built, swaps, decor };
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
