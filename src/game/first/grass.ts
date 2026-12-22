/** The part of the garden nobody mowed. A tuft stands until the mower has been there. */

import { LAWN_CELL, LAWN_COLS, LAWN_ROWS, type Game } from "../engine/state";
import { LAWN } from "../world";
import { Batch, type GL } from "./gl";
import { Kit } from "./kit";

const LEAF = ["leaf", "leafDark", "leafOlive", "leaf"] as const;

export function tallGrass(gl: GL) {
  const batch = new Batch(gl, true), k = new Kit(batch);
  let owner: Game | null = null, cut = -1;
  return (g: Game) => {
    if (owner === g && cut === g.mowedCount) return batch;
    [owner, cut] = [g, g.mowedCount];
    batch.clear();
    k.at(0, 0);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < LAWN_COLS * LAWN_ROWS; i++) for (let j = 0; j < 7; j++) {
      const x = LAWN.x + ((i % LAWN_COLS) + r()) * LAWN_CELL, y = LAWN.y + (Math.floor(i / LAWN_COLS) + r()) * LAWN_CELL, a = r() * Math.PI, h = 15 + r() * 19, w = 1.6 + r() * 1.6, lx = (r() - 0.5) * 13, ly = (r() - 0.5) * 13, tone = 0.86 + r() * 0.4, leaf = LEAF[Math.floor(r() * 4)];
      if (g.mowed[i]) continue;
      const dx = Math.cos(a) * w, dy = Math.sin(a) * w;
      k.face(leaf, [x + lx - dx * 0.2, y + ly - dy * 0.2, h], [x + lx + dx * 0.2, y + ly + dy * 0.2, h], [x + dx, y + dy, 0], [x - dx, y - dy, 0], false, tone);
    }
    return batch;
  };
}
