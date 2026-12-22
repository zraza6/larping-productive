/** Same shape, different excuse: what the monster wears tells you what you are avoiding. */

import { Batch, type GL } from "./gl";
import { Kit } from "./kit";

/** Clay in other colours. The numbers are light, not paint: they can go above one. */
export const HUES: Record<string, [number, number, number] | undefined> = {
  exam: [0.14, 0.27, 1.2], job: [0.72, 0.17, 0.92], email: [2.3, 1.2, 0.07], room: [0.34, 0.86, 0.14], gym: [2.5, 0.52, 0.05],
};

/** Built for somebody one hundred high, standing at zero and looking to the front. */
export function buildHats(gl: GL): Record<string, Batch> {
  const make = (f: (k: Kit) => void) => {
    const b = new Batch(gl, true);
    f(new Kit(b).at(0, 0, 0, 0, 0.01));
    return b;
  };
  return {
    exam: make((k) => {
      k.tube("black", 0, -2, 90, 99, 18, 17, 14).at(0, 0, 40, 0, 0.01).box("black", -25, -25, 99, 25, 25, 102).ball("gold", 0, 0, 103, 2.4, 0.6, 7, 4);
      k.at(0, 0, 0, 0, 0.01).bar("gold", [0, 0, 102.6], [22, 14, 102.6], 1).bar("gold", [22, 14, 102.6], [23, 16, 87], 1.1).ball("gold", 23, 16, 86, 3, 1.4, 7, 4);
    }),
    job: make((k) => {
      k.tube("black", 0, -2, 91, 94, 27, 26, 16).tube("black", 0, -2, 94, 109, 17, 15, 14).tube("red", 0, -2, 94, 97.5, 17.6, 17.4, 14);
      k.box("navy", -3, 30, 44, 3, 39, 49).box("navy", -5, 32, 24, 5, 40, 44, { slim: 1.5 }).box("gold", -4.6, 39.4, 32, 4.6, 40.6, 34.5);
    }),
    email: make((k) => {
      k.at(0, 0, 8, 0, 0.01).box("paper", -23, -14, 92, 23, 13, 96, { lean: [0, -3] }).box("paper", -23, -3, 94, 23, 1, 120, { lean: [0, -5] }).bar("creamDark", [-22, 2, 119], [0, 3, 106], 0.8).bar("creamDark", [22, 2, 119], [0, 3, 106], 0.8).ball("paintRed", 22, 4, 119, 6.5, 1, 9, 6);
    }),
    room: make((k) => {
      for (let i = 0; i < 5; i++) k.tube(i % 2 ? "red" : "sheet", 0 + i * 1.2, -2, 89 + i * 5, 94.2 + i * 5, 17 - i * 1.3, 16 - i * 1.3, 12);
      k.ball("sheet", 9, 0, 115, 10, 0.8, 10, 6).ball("red", 21, 3, 111, 8, 0.9, 10, 6);
    }),
    gym: make((k) => {
      k.tube("sheet", 0, -1, 83, 92, 27, 23, 18).tube("red", 0, -1, 86.4, 88.8, 26.4, 25.2, 18);
      k.bar("iron", [30, 40, 42], [52, 40, 42], 2);
      for (const x of [30, 52]) k.wheel(x, 40, 42, 7, 5, "x", "coatGrey", "iron");
    }),
  };
}
