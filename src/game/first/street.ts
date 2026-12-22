/** The rest of the neighbourhood: houses on both sides of the street, trees, hedges. */

import type { Decor } from "./furniture";
import { Batch, type GL } from "./gl";
import { Kit, type Material } from "./kit";

/** Middle of the front, which way it faces (0 south, 180 north), how tall, and which model. */
const HOUSES: [x: number, y: number, turn: number, h: number, model: string][] = [
  [-520, 2110, 180, 400, "house-3"], [140, 2120, 180, 420, "house-1"], [860, 2110, 180, 330, "house-2"], [1580, 2120, 180, 440, "house-3"], [2270, 2110, 180, 330, "house-2"], [2960, 2120, 180, 420, "house-1"], [3660, 2110, 180, 420, "house-3"],
  [-520, 760, 0, 420, "house-1"], [-1240, 800, 0, 330, "house-2"], [3190, 760, 0, 440, "house-3"], [3900, 800, 0, 420, "house-1"], [4600, 780, 0, 330, "house-2"], [-1960, 780, 0, 420, "house-3"],
  [300, -900, 180, 420, "house-1"], [1150, -980, 180, 330, "house-2"], [2050, -900, 180, 420, "house-3"], [2900, -960, 180, 400, "house-1"],
];
const TREES: [x: number, y: number, h: number][] = [
  [88, 1290, 300], [700, 1300, 270], [2690, 1290, 300], [480, 1760, 310], [1240, 1760, 280], [1790, 1760, 320], [-260, 1300, 320], [-300, 1770, 300], [2860, 1770, 290], [3000, 1300, 310], [3420, 1770, 320], [-900, 1300, 290], [-1000, 1770, 320], [3700, 1300, 300],
  [-140, 420, 340], [-240, 980, 300], [2820, 520, 330], [2860, 60, 350], [-200, -120, 360], [620, -260, 340], [1420, -320, 370], [2300, -260, 350], [1000, -620, 340], [1800, -640, 360],
];
const PAINT: Material[] = ["navy", "yellow", "brick"];

export function buildStreet(gl: GL) {
  const decor: Decor[] = [], hedges = new Batch(gl, true), k = new Kit(hedges);
  const real = (model: string, x: number, y: number, turn: number, h: number, spare: (k: Kit) => void) => {
    const b = new Batch(gl, true);
    spare(new Kit(b).at(x, y, turn));
    decor.push({ model, x, y, z: 0, h, turn: ((90 + turn) * Math.PI) / 180, deep: 1, spare: b });
  };
  HOUSES.forEach(([x, y, turn, h, model], i) => real(model, x, y, turn, h, (k) => k.box(PAINT[i % 3], -170, -130, 0, 170, 130, h * 0.6).box("shingle", -186, -146, h * 0.6, 186, 146, h, { slim: 120 }).box("paintCream", -24, 130, 0, 24, 133, 96)));
  for (const [x, y, h] of TREES) real("street-tree", x, y, (x * 7) % 360, h, (k) => k.tube("bark", 0, 0, 0, h * 0.4, 9, 7, 8).ball("leaf", 0, 0, h * 0.68, h * 0.3, 1, 10, 7));
  // Kerb, garden paths and hedges on the other side.
  for (let x = -1400; x < 4200; x += 200) k.at(0, 0).box("stone", x, 1716, 0, x + 199, 1722, 5);
  for (const [x, y, turn] of HOUSES) if (turn === 180 && y > 1700) {
    for (let i = 0; i < 6; i++) k.at(x, 1744 + i * 42).box("stone", -26, -18, 0, 26, 18, 1.4);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.at(x + s * (90 + i * 44), 1960 + (i % 2) * 5).ball("leafDark", 0, 0, 16, 26, 0.8, 9, 5);
  }
  return { decor, hedges };
}
