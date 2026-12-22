/** The whole property, measured on the map image. Units are world pixels. */
export const W = 2720;
export const H = 1530;
/**
 * The upper floor lies south of the street in the same plane, so every rule works there without knowing it is upstairs.
 * Only the stairs connect the two.
 */
export const ALL_H = 2900;
export const UP = { x: 440, y: 1640, w: 1825, h: 1212 };
const UPSTAIRS = 1580;
export const upstairs = (p: { y: number }) => p.y > UPSTAIRS;

export type Box = readonly [x1: number, y1: number, x2: number, y2: number];
/** From the picture of the upper floor to the world. */
export const up = (u: number, v: number) => ({ x: Math.round(UP.x + (u - 190) * 1.496), y: Math.round(UP.y + (v - 65) * 1.496) });
const above = (u1: number, v1: number, u2: number, v2: number): Box => [up(u1, v1).x, up(u1, v1).y, up(u2, v2).x, up(u2, v2).y];

/** Furniture is smaller to your legs than to your eyes, so nobody hangs on the corner of a chair. */
const slim = ([x1, y1, x2, y2]: Box): Box => {
  const w = Math.min(13, (x2 - x1) * 0.24), h = Math.min(13, (y2 - y1) * 0.24);
  return [x1 + w, y1 + h, x2 - w, y2 - h];
};

/** Everything you cannot walk through: walls first, then furniture. */
export const BLOCKS: Box[] = [
  // Garden fence and what stands in the garden
  [0, 0, 860, 140], [0, 0, 64, 1120], [40, 1048, 404, 1120], [466, 1052, 860, 1120], [818, 0, 858, 325],
  [200, 452, 292, 520], [482, 180, 798, 322], [484, 342, 642, 468], [714, 338, 806, 468], [772, 765, 858, 1060],
  // House shell and inner walls
  [856, 0, 878, 1190], [856, 0, 1300, 348], [1286, 120, 1306, 540], [856, 622, 1290, 795], [1286, 610, 1306, 855],
  [1306, 622, 1408, 768], [1306, 768, 1324, 800], [1390, 768, 1408, 800], [1300, 0, 1626, 345], [1300, 438, 1418, 552], [1508, 438, 1642, 552], [1624, 120, 1642, 552],
  [1640, 0, 2062, 345], [2044, 120, 2062, 545], [2044, 612, 2062, 1080], [1524, 622, 1628, 826], [1620, 610, 1640, 855],
  [1640, 622, 2062, 846], [1288, 930, 1418, 1048], [1288, 1048, 1310, 1215], [1306, 1060, 1396, 1215],
  [1508, 930, 1640, 1032], [1535, 1055, 1640, 1215], [1640, 1055, 2062, 1205], [850, 1055, 1396, 1212],
  ...([
  // Bedroom
  [880, 348, 1045, 468], [1048, 348, 1108, 378], [1178, 348, 1282, 372], [1236, 400, 1300, 535], [880, 585, 950, 625],
  [983, 590, 1112, 625],
  // Bathroom
  [1345, 345, 1390, 380], [1400, 345, 1425, 364], [1446, 345, 1484, 366], [1535, 345, 1624, 432], [1306, 405, 1360, 440],
  // Office
  [1652, 345, 1705, 372], [1718, 345, 1910, 388], [1922, 345, 2036, 372], [1938, 372, 2034, 485], [1640, 398, 1682, 532],
  // Living room and hall
  [884, 850, 962, 960], [884, 960, 960, 1060], [955, 1008, 995, 1055], [1030, 905, 1152, 972], [1000, 990, 1180, 1055],
  [1205, 970, 1286, 1055], [1012, 795, 1165, 830], [1175, 795, 1277, 830], [900, 795, 930, 828], [955, 795, 1000, 830],
  [1575, 1000, 1612, 1052],
  // Kitchen
  [1640, 850, 1686, 868], [2002, 898, 2044, 1060], [1722, 922, 1938, 1038], [1788, 904, 1822, 924], [1856, 904, 1892, 924],
  [1645, 985, 1695, 1060],
  // Garage
  ] as Box[]).map(slim),
  [2062, 0, 2720, 415], [2236, 360, 2432, 455], [2186, 390, 2232, 450], [2066, 330, 2108, 450], [2442, 300, 2602, 455],
  [2536, 460, 2612, 635], [2564, 605, 2612, 668], [2524, 660, 2612, 805], [2612, 230, 2632, 1042], [2064, 680, 2120, 848],
  [2062, 848, 2174, 1042], [2362, 725, 2494, 972], [2516, 848, 2632, 1042], [2540, 1010, 2632, 1095], [2070, 1010, 2136, 1172],
  // Front yard and the edges of the world
  [1590, 1300, 1610, 1325], [2632, 0, 2720, 1045], [0, 1426, 2720, 1530],
  // Upstairs: the shell, then the rooms, the corridor walls, the stairwell and the balcony
  above(150, 65, 211, 875), above(1389, 65, 1450, 875), above(190, 40, 1410, 202), above(586, 75, 598, 310), above(1003, 75, 1015, 310),
  above(200, 310, 408, 422), above(482, 310, 763, 422), above(837, 310, 1118, 422), above(1192, 310, 1400, 422),
  above(200, 493, 408, 613), above(482, 493, 597, 613), above(1003, 493, 1118, 613), above(1192, 493, 1400, 613),
  above(586, 493, 597, 677), above(586, 735, 597, 875), above(1003, 493, 1015, 677), above(1003, 735, 1014, 875),
  above(190, 750, 745, 762), above(858, 750, 1410, 762), above(586, 806, 1014, 875), above(190, 762, 586, 875), above(1014, 762, 1410, 875),
  above(590, 490, 842, 672), above(842, 490, 870, 518), above(842, 626, 870, 672),
  // Game room, library, music room
  ...([
  above(217, 200, 292, 246), above(222, 272, 275, 310), above(365, 185, 472, 228), above(505, 180, 585, 225), above(512, 240, 583, 300),
  above(600, 105, 848, 222), above(865, 175, 998, 238), above(912, 195, 960, 250), above(600, 252, 668, 310), above(890, 257, 1000, 310),
  above(1032, 120, 1164, 225), above(1175, 138, 1212, 226), above(1015, 250, 1042, 310), above(1293, 130, 1350, 248), above(1335, 197, 1388, 275),
  // Corridor, guest room, home gym, balcony
  above(213, 352, 318, 446), above(1298, 352, 1390, 446), above(215, 565, 326, 706), above(330, 560, 370, 636), above(498, 570, 578, 640),
  above(970, 497, 1002, 660), above(1024, 558, 1152, 683), above(1212, 605, 1278, 655), above(1283, 575, 1378, 643), above(1330, 687, 1384, 742), above(893, 737, 965, 838),
  ] as Box[]).map(slim),
];

/** Step on one end and you come out at the other. */
export const STAIRS = [
  { x: 1354, y: 792, out: { x: 1357, y: 866 }, heading: Math.PI / 2 },
  { ...up(863, 571), out: up(912, 571), heading: 0 },
];
/** Where somebody on this floor has to go first to reach a place on the other one. */
export const toward = <T extends { x: number; y: number }>(from: { y: number }, to: T): T => (upstairs(from) === upstairs(to) ? to : { ...to, x: STAIRS[Number(upstairs(from))].x, y: STAIRS[Number(upstairs(from))].y });

export const ROOMS: { name: string; box: Box }[] = [
  { name: "Bedroom", box: [878, 345, 1296, 622] },
  { name: "Bathroom", box: [1306, 340, 1624, 540] },
  { name: "Your desk", box: [1642, 340, 2050, 622] },
  { name: "Garage", box: [2062, 410, 2612, 1042] },
  { name: "Living room", box: [878, 795, 1290, 1055] },
  { name: "Kitchen", box: [1640, 850, 2044, 1055] },
  { name: "Hallway", box: [1296, 540, 1640, 1060] },
  { name: "Garden", box: [60, 140, 858, 1060] },
  { name: "Driveway", box: [2160, 1042, 2516, 1345] },
  { name: "Sidewalk", box: [0, 1345, 2720, 1430] },
  { name: "Front yard", box: [0, 1060, 2720, 1345] },
  { name: "Game room", box: above(200, 190, 592, 366) }, { name: "Library", box: above(592, 190, 1009, 366) }, { name: "Music room", box: above(1009, 190, 1400, 366) },
  { name: "Guest room", box: above(200, 553, 592, 756) }, { name: "Home gym", box: above(1009, 553, 1400, 756) }, { name: "Balcony", box: above(592, 756, 1009, 820) },
  { name: "Upstairs", box: above(200, 366, 1400, 756) },
];

export function roomAt(x: number, y: number): string {
  return ROOMS.find(({ box: b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])?.name ?? "";
}

/** Lawns where you can touch grass. */
const GRASS: Box[] = [[64, 325, 772, 1050], [20, 1125, 1396, 1342], [1540, 1215, 2160, 1342], [2520, 1100, 2700, 1342]];
export const onGrass = (x: number, y: number) => GRASS.some((b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);

/** The part of the garden that grew too tall. */
export const LAWN = { x: 74, y: 545, w: 690, h: 490 };

export type Light = { x: number; y: number; r: number; power: number; kind: "lamp" | "tv" | "ember" };
export const LIGHTS: Light[] = [
  { x: 1078, y: 300, r: 260, power: 0.95, kind: "lamp" }, { x: 1180, y: 520, r: 200, power: 0.45, kind: "lamp" },
  { x: 1466, y: 200, r: 260, power: 0.95, kind: "lamp" }, { x: 1465, y: 440, r: 160, power: 0.5, kind: "lamp" },
  { x: 1755, y: 290, r: 280, power: 0.95, kind: "lamp" }, { x: 1900, y: 480, r: 230, power: 0.6, kind: "lamp" },
  { x: 915, y: 740, r: 260, power: 0.95, kind: "lamp" }, { x: 972, y: 985, r: 210, power: 0.8, kind: "lamp" },
  { x: 1095, y: 790, r: 230, power: 0.7, kind: "tv" }, { x: 1465, y: 740, r: 250, power: 0.75, kind: "lamp" },
  { x: 1465, y: 1010, r: 220, power: 0.85, kind: "lamp" }, { x: 1850, y: 760, r: 330, power: 0.95, kind: "lamp" },
  { x: 1840, y: 980, r: 230, power: 0.6, kind: "lamp" }, { x: 2330, y: 470, r: 330, power: 0.85, kind: "lamp" },
  { x: 2330, y: 800, r: 300, power: 0.6, kind: "lamp" }, { x: 2340, y: 1080, r: 220, power: 0.5, kind: "lamp" },
  { x: 562, y: 395, r: 150, power: 0.8, kind: "ember" }, { x: 760, y: 440, r: 90, power: 0.4, kind: "lamp" },
  { x: 1090, y: 1090, r: 190, power: 0.5, kind: "lamp" }, { x: 1830, y: 1090, r: 200, power: 0.5, kind: "lamp" },
  { ...up(978, 170), r: 260, power: 0.9, kind: "lamp" }, { ...up(314, 350), r: 240, power: 0.85, kind: "lamp" }, { ...up(1285, 350), r: 240, power: 0.85, kind: "lamp" },
  { ...up(348, 580), r: 250, power: 0.9, kind: "lamp" }, { ...up(418, 170), r: 220, power: 0.7, kind: "tv" }, { ...up(1200, 240), r: 300, power: 0.75, kind: "lamp" },
  { ...up(720, 250), r: 260, power: 0.6, kind: "lamp" }, { ...up(800, 450), r: 300, power: 0.7, kind: "lamp" }, { ...up(930, 610), r: 240, power: 0.6, kind: "lamp" },
  { ...up(1210, 690), r: 300, power: 0.75, kind: "lamp" }, { ...up(500, 690), r: 200, power: 0.4, kind: "lamp" }, { ...up(800, 740), r: 200, power: 0.45, kind: "lamp" },
];

/** The oak's crown: drawn again over anyone who walks behind it. */
export const CROWN: [number, number][] = [
  [250, 62], [300, 78], [335, 108], [372, 112], [405, 150], [412, 190], [440, 222], [450, 262], [448, 305], [425, 325],
  [398, 345], [385, 372], [340, 378], [306, 372], [292, 400], [282, 440], [205, 440], [205, 392], [150, 382], [95, 365],
  [82, 335], [48, 312], [34, 270], [45, 222], [78, 200], [76, 160], [98, 115], [150, 106], [186, 76],
];
export const CROWN_BASE = 505;

export const DESK = { x: 1765, y: 500 };
export const BINS = { x: 2160, y: 1130 };
export const BREAKER = { x: 2150, y: 470 };
/** Fresh air, and the only thing up there that is worth looking at. */
export const BALCONY = up(862, 785);
