/** Every piece of furniture, tree and tool on the property, built by hand. Sizes in world units: you are 126 tall. */

import type { Batch, V3 } from "./gl";
import type { Kit, Material } from "./kit";

export function sofa(k: Kit, seats: number) {
  const w = seats * 26 + 14, h = w - 13;
  k.box("creamDark", -w, -31, 6, w, 27, 24);
  for (let i = 0; i < seats; i++) {
    const a = -h + (i * 2 * h) / seats, b = -h + ((i + 1) * 2 * h) / seats;
    k.box("cream", a + 0.6, -14, 24, b - 0.6, 30, 38, { slim: 1.5 });
    k.box("cream", a + 1, -24, 38, b - 1, -9, 74, { lean: [0, -5], slim: 2 });
  }
  k.box("creamDark", -h, -33, 24, h, -23, 70, { lean: [0, -4] });
  for (const s of [-1, 1]) {
    k.box("cream", s > 0 ? h : -w, -33, 6, s > 0 ? w : -h, 30, 52, { slim: 1.5 });
    for (const y of [-27, 22]) k.box("woodDark", s * (w - 8) - 3, y - 3, 0, s * (w - 8) + 3, y + 3, 6);
  }
}
export function cushion(k: Kit, m: Material) {
  k.box(m, -13, -4, 0, 13, 5, 24, { lean: [0, -6], slim: 2 });
}

export function chair(k: Kit) {
  for (const [x, y] of [[-16, -15], [16, -15], [-16, 15], [16, 15]]) k.box("wood", x - 2.4, y - 2.4, 0, x + 2.4, y + 2.4, y < 0 ? 84 : 35, { lean: y < 0 ? [0, -4] : [0, 0] });
  k.box("woodLight", -19, -18, 34, 19, 19, 39);
  k.box("wood", -18, -21.5, 74, 18, -17.5, 84);
  k.box("wood", -18, -19.5, 50, 18, -16.5, 55);
  for (const x of [-9, 0, 9]) k.box("wood", x - 1.8, -20, 54, x + 1.8, -17.5, 75);
  k.box("wood", -15, 13, 14, 15, 15, 18);
}

export function officeChair(k: Kit) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    k.bar("iron", [0, 0, 9], [Math.cos(a) * 25, Math.sin(a) * 25, 6], 2).wheel(Math.cos(a) * 25, Math.sin(a) * 25, 4, 4, 4, i % 2 ? "x" : "y", "iron");
  }
  k.tube("steel", 0, 0, 8, 34, 2.6, 2.6, 8);
  k.box("rubber", -22, -20, 34, 22, 22, 42, { slim: 2, top: "coat" });
  k.box("rubber", -19, -25, 50, 19, -19, 92, { lean: [0, -5], slim: 2 }).bar("iron", [0, -18, 38], [0, -23, 56], 2.4);
  for (const s of [-1, 1]) k.bar("iron", [s * 21, 0, 38], [s * 25, -2, 56], 1.6).box("rubber", s * 25 - 3, -13, 56, s * 25 + 3, 12, 60);
}

export function table(k: Kit, w: number, d: number, h: number, m: Material = "wood", leg = 4) {
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box("woodDark", x * (w - leg - 3) - leg, y * (d - leg - 2) - leg, 0, x * (w - leg - 3) + leg, y * (d - leg - 2) + leg, h - 5);
  k.box("woodDark", -w + 6, -d + 5, h - 13, w - 6, d - 5, h - 4).box(m, -w, -d, h - 5, w, d, h);
}

export function vase(k: Kit, m: Material = "pot") {
  k.tube(m, 0, 0, 0, 13, 4, 6.5, 9, { lid: null }).tube(m, 0, 0, 13, 18, 6.5, 4, 9, { lid: "soil" });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 5 + (i % 3) * 3, z = 30 + (i % 3) * 4;
    k.bar("leaf", [0, 0, 17], [Math.cos(a) * r, Math.sin(a) * r, z], 0.7).ball(i % 2 ? "pink" : "paintRed", Math.cos(a) * r, Math.sin(a) * r, z + 2, 4.4, 0.8, 6, 3);
  }
}

export function bed(k: Kit) {
  k.box("wood", -80, -62, 4, 80, 58, 22).box("woodDark", -82, -66, 0, 82, -59, 74).box("wood", -76, -59.5, 30, 76, -58, 68).box("wood", -82, 56, 0, 82, 62, 44);
  for (const s of [-1, 1]) k.tube("woodDark", s * 80, -62, 0, 82, 4, 4, 8).ball("woodDark", s * 80, -62, 85, 5.5, 1, 8, 4).tube("woodDark", s * 80, 59, 0, 50, 4, 4, 8);
  k.box("sheet", -76, -58, 22, 76, 56, 36, { slim: 1.5 }).box("quilt", -78, -14, 20, 78, 56, 40, { slim: 1 }).box("sheet", -77.5, -24, 34, 77.5, -13, 41, { slim: 1 });
  for (const s of [-1, 1]) k.box("sheet", s * 37 - 28, -56, 36, s * 37 + 28, -30, 48, { slim: 4 });
}

export function nightstand(k: Kit, lamp = true) {
  k.box("wood", -25, -14, 0, 25, 14, 42).box("woodLight", -27, -16, 42, 27, 16, 46).box("woodLight", -20, 13.5, 24, 20, 15.5, 37).ball("brass", 0, 17, 30, 2.4, 1, 6, 3);
  if (lamp) deskLamp(k, 0, 0, 46);
}
export function deskLamp(k: Kit, x: number, y: number, z: number) {
  k.tube("brass", x, y, z, z + 3, 8, 7, 10).tube("brass", x, y, z + 3, z + 18, 3, 2, 8).tube("shade", x, y, z + 17, z + 36, 14, 8.5, 12, { k: 1.9 });
}
export function floorLamp(k: Kit) {
  k.tube("brass", 0, 0, 0, 4, 14, 12, 12).tube("brass", 0, 0, 4, 118, 1.8, 1.8, 8).tube("shade", 0, 0, 112, 146, 23, 15, 14, { k: 1.9 });
}

export function palm(k: Kit, size = 1) {
  k.tube("clay", 0, 0, 0, 22 * size, 11 * size, 15 * size, 12, { lid: null }).tube("clay", 0, 0, 22 * size, 27 * size, 17 * size, 17 * size, 12, { lid: "soil" });
  for (let i = 0; i < 15; i++) k.frond(i % 3 ? "leaf" : "leafDark", 0, 0, 27 * size, i * 137.5, (34 + (i % 4) * 7) * size, 6.5 * size, (64 - (i % 5) * 9) * size, (46 + (i % 3) * 12) * size);
}
export function snake(k: Kit, size = 1) {
  k.tube("pot", 0, 0, 0, 25 * size, 11 * size, 14 * size, 12, { lid: "soil" });
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, r = 2 + (i % 4) * 2, h = (44 + ((i * 17) % 26)) * size, x = Math.cos(a) * r * size, y = Math.sin(a) * r * size, w = 3.6 * size, lx = Math.cos(a) * 7 * size, ly = Math.sin(a) * 7 * size, c = Math.cos(a + 1.5) * w, s = Math.sin(a + 1.5) * w;
    k.face(i % 2 ? "leaf" : "leafDark", [x + lx, y + ly, 24 * size + h], [x + lx, y + ly, 24 * size + h], [x + c, y + s, 24 * size], [x - c, y - s, 24 * size], false).face("leafOlive", [x + lx * 0.6 - c, y + ly * 0.6 - s, 24 * size + h * 0.55], [x + lx * 0.6 + c, y + ly * 0.6 + s, 24 * size + h * 0.55], [x + c, y + s, 24 * size], [x - c, y - s, 24 * size], false);
  }
}
export function bush(k: Kit, r: number, flowers = false) {
  k.ball("leafDark", 0, 0, r * 0.6, r * 0.92, 0.85).ball("leaf", -r * 0.42, r * 0.2, r * 0.62, r * 0.62, 0.9).ball("leaf", r * 0.42, r * 0.14, r * 0.7, r * 0.6, 0.9).ball("leaf", 0, -r * 0.1, r * 1.02, r * 0.58, 0.85);
  if (flowers) for (let i = 0; i < 13; i++) {
    const a = i * 2.4, b = 0.25 + ((i * 5) % 9) / 9;
    k.ball("pink", Math.cos(a) * Math.cos(b) * r * 1.0, Math.sin(a) * Math.cos(b) * r * 0.95, r * 0.7 + Math.sin(b) * r * 0.85, 4.4, 0.8, 6, 3);
  }
}
export function tulips(k: Kit, w: number) {
  k.box("soil", -w, -9, 0, w, 9, 4);
  for (let i = 0; i < Math.floor(w / 5); i++) {
    const x = -w + 6 + (i * (2 * w - 12)) / Math.max(1, Math.floor(w / 5) - 1), y = (i % 2 ? 4 : -4), h = 26 + ((i * 7) % 10);
    k.bar("leaf", [x, y, 3], [x + (i % 3) - 1, y, h], 0.9).tube(i % 3 ? "paintRed" : "yellow", x + (i % 3) - 1, y, h, h + 9, 2, 4.4, 6, { lid: null }).frond("leaf", x, y, 4, i * 140, 11, 2.6, 24, 12);
  }
}
export function oak(k: Kit) {
  k.tube("bark", 0, 0, 0, 30, 46, 27, 12, { lid: null }).tube("bark", 0, 0, 30, 190, 27, 20, 12);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    k.bar("bark", [Math.cos(a) * 26, Math.sin(a) * 26, 14], [Math.cos(a) * 62, Math.sin(a) * 50, 0], 8).bar("bark", [0, 0, 160], [Math.cos(a) * 100, Math.sin(a) * 74, 238], 8);
  }
  for (const [x, y, z, r] of [[0, 0, 330, 104], [-96, 20, 268, 82], [96, 14, 272, 84], [0, 74, 268, 80], [0, -70, 276, 80], [-58, 46, 354, 74], [64, 40, 350, 74], [6, -30, 402, 72], [-130, -8, 306, 56], [132, -6, 312, 56], [-50, -58, 340, 70], [58, -56, 336, 70]]) {
    k.ball(z > 330 ? "leafOlive" : "leaf", x, y, z, r, 0.82, 11, 6).ball("leafDark", x + 6, y + 4, z - r * 0.22, r * 0.9, 0.72, 10, 5);
  }
}

export function tub(k: Kit) {
  const w = 38, d = 42;
  for (const [a, b, c, e] of [[-w, -d, w, -d + 6], [-w, d - 6, w, d], [-w, -d + 6, -w + 6, d - 6], [w - 6, -d + 6, w, d - 6]]) k.box("china", a, b, 10, c, e, 46);
  k.box("china", -w + 5, -d + 5, 9, w - 5, d - 5, 14).face("water", [-w + 6, -d + 6, 34], [w - 6, -d + 6, 34], [w - 6, d - 6, 34], [-w + 6, d - 6, 34]);
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.ball("brass", x * (w - 7), y * (d - 7), 6, 6, 1, 7, 4);
  for (let i = 0; i < 6; i++) k.ball("sheet", -18 + i * 8, -22 + ((i * 13) % 22), 36, 7, 0.6, 7, 3);
  k.tube("brass", -7, -d + 3, 46, 62, 2, 2, 7).tube("brass", 7, -d + 3, 46, 62, 2, 2, 7).bar("brass", [0, -d + 3, 58], [0, -d + 17, 54], 2);
}
export function toilet(k: Kit) {
  k.box("china", -18, -18, 34, 18, -4, 68, { slim: 1 }).box("china", -20, -20, 68, 20, -2, 73).tube("china", 0, 10, 0, 26, 9, 12, 10).tube("china", 0, 10, 26, 38, 12, 17, 12).tube("creamDark", 0, 10, 38, 41, 17.5, 17.5, 12).face("china", [-15, -4, 41], [15, -4, 41], [13, -1, 70], [-13, -1, 70]).box("steel", 9, -3, 60, 14, -1, 63);
}
export function sink(k: Kit) {
  k.tube("china", 0, 0, 0, 50, 10, 7, 10);
  for (const [a, b, c, d] of [[-30, -17, 30, -11], [-30, 13, 30, 19], [-30, -11, -24, 13], [24, -11, 30, 13]]) k.box("china", a, b, 50, c, d, 62);
  k.box("china", -28, -15, 48, 28, 17, 53).tube("brass", -9, -14, 62, 67, 2.4, 2, 7).tube("brass", 9, -14, 62, 67, 2.4, 2, 7).tube("brass", 0, -14, 62, 71, 1.8, 1.8, 7).bar("brass", [0, -14, 70], [0, -3, 66], 1.8);
}

export function desk(k: Kit) {
  k.box("wood", -96, -20, 46, 96, 21, 52).box("woodDark", -92, -18, 0, -50, 18, 46).box("woodDark", 50, -18, 0, 92, 18, 46);
  for (const s of [-1, 1]) for (const z of [3, 18, 32]) k.box("woodLight", s * 71 - 18, 17.5, z, s * 71 + 18, 20, z + 12).ball("brass", s * 71, 21.5, z + 6, 2, 1, 6, 3);
}
export function computer(k: Kit) {
  k.box("paintCream", -24, -14, 0, 24, 12, 9).box("paintCream", -22, -16, 9, 22, 10, 50, { slim: 1 }).face("screen", [-16, 10.6, 45], [16, 10.6, 45], [16, 10.6, 18], [-16, 10.6, 18], true, 1.7).box("paintCream", -13, -26, 14, 13, -16, 42);
  k.box("keys", -22, 18, 0, 22, 31, 3);
}
export function books(k: Kit, n: number) {
  const m: Material[] = ["plum", "paintRed", "leafDark", "coat", "brass", "woodDark"];
  for (let i = 0; i < n; i++) k.box(m[(i * 5) % 6], i * 5, -7, 0, i * 5 + 4.4, 7, 19 + ((i * 7) % 8));
}
export function television(k: Kit) {
  k.box("black", -26, -9, 0, 26, 9, 4).box("black", -4, -3, 4, 4, 3, 10).box("black", -56, -5, 10, 56, 4, 74).face("glass", [-51, 4.6, 70], [51, 4.6, 70], [51, 4.6, 15], [-51, 4.6, 15], true, 1.5);
}
export function radio(k: Kit) {
  k.box("wood", -20, -8, 0, 20, 8, 24).box("creamDark", -17, 7.5, 4, 3, 9, 20).tube("brass", 11, 7, 8, 16, 4, 4, 8).bar("steel", [14, -5, 24], [24, -5, 48], 0.7);
}
export function coats(k: Kit) {
  k.tube("wood", 0, 0, 0, 128, 3, 2.4, 8).ball("woodDark", 0, 0, 131, 5, 1, 8, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6, x = Math.cos(a), y = Math.sin(a);
    k.bar("wood", [0, 0, 10], [x * 23, y * 23, 1], 2.4).bar("wood", [0, 0, 108], [x * 15, y * 15, 120], 1.8);
    if (i < 3) k.box((["coat", "coatGrey", "red"] as const)[i], x * 15 - 10, y * 15 - 6, 46 + i * 5, x * 15 + 10, y * 15 + 6, 113, { slim: 4 });
  }
}

export function washer(k: Kit) {
  k.box("china", -31, -31, 0, 31, 31, 62).box("paintCream", -29, 30.5, 50, 29, 32, 60).wheel(0, 32, 26, 19, 3, "y", "glass", "steel").tube("steel", 17, 31, 53, 57, 3, 3, 8);
}
export function basket(k: Kit) {
  k.tube("wicker", 0, 0, 0, 42, 22, 28, 12, { lid: null }).tube("wicker", 0, 0, 40, 45, 30, 30, 12, { lid: null });
  for (const [m, x, y, z] of [["red", -9, 4, 42], ["leafDark", 10, -6, 44], ["yellow", 4, 11, 42], ["sheet", -4, -11, 45], ["coatGrey", 13, 8, 41]] as const) k.ball(m, x, y, z, 13, 0.7, 7, 4);
}
export function bike(k: Kit) {
  // Along y, so it can lean on the garage wall.
  const m = "paintRed";
  k.wheel(0, -34, 20, 20, 3, "x", "steel", "rubber", true).wheel(0, 34, 20, 20, 3, "x", "steel", "rubber", true);
  k.bar(m, [0, 34, 20], [0, 6, 18], 1.6).bar(m, [0, 34, 20], [0, 12, 50], 1.4).bar(m, [0, 6, 18], [0, 13, 54], 1.8).bar(m, [0, 12, 50], [0, -22, 52], 1.9).bar(m, [0, 6, 18], [0, -23, 48], 1.9).bar(m, [0, -34, 20], [0, -21, 62], 1.9);
  k.bar("steel", [-17, -19, 66], [17, -19, 66], 1.4).bar("steel", [0, -21, 58], [0, -19, 66], 1.6).box("rubber", -5, 6, 54, 5, 24, 58, { slim: 1 }).wheel(2, 6, 18, 6, 2, "x", "steel", "iron").bar("iron", [3, 6, 18], [8, 6, 8], 1.2).bar("iron", [-3, 6, 18], [-8, 6, 28], 1.2);
}
export function workbench(k: Kit) {
  k.box("woodLight", -98, -20, 44, 98, 20, 50).box("wood", -92, -16, 8, 92, 14, 12);
  for (const [x, y] of [[-90, -15], [90, -15], [-90, 15], [90, 15]]) k.box("woodDark", x - 4, y - 4, 0, x + 4, y + 4, 44);
  k.box("woodDark", 36, -14, 14, 84, 15, 43).box("wood", 40, 14.5, 30, 80, 16.5, 41).box("wood", 40, 14.5, 16, 80, 16.5, 28).tube("binGreen", -62, 0, 12, 34, 12, 14, 10, { lid: "soil" }).box("paintRed", -34, -8, 12, 2, 10, 30);
  k.box("iron", -86, -12, 50, -56, 4, 66).bar("steel", [-30, 4, 52], [6, 8, 52], 1.6).bar("wood", [-4, 0, 52], [18, 10, 52], 1.6).box("iron", 14, 6, 50, 24, 14, 57);
}
export function shelfUnit(k: Kit, w: number, d: number, h: number, levels: number) {
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box("iron", x * w - 2, y * d - 2, 0, x * w + 2, y * d + 2, h);
  const goods: Material[] = ["woodLight", "steel", "paintRed", "coat", "clay", "pot"];
  for (let i = 0; i < levels; i++) {
    const z = 6 + (i * (h - 8)) / (levels - 1 || 1);
    k.box("iron", -w, -d, z, w, d, z + 3);
    for (let j = 0; j < Math.floor(w / 14); j++) {
      const x = -w + 16 + j * ((2 * w - 30) / Math.max(1, Math.floor(w / 14) - 1)), g = goods[(i * 3 + j) % 6];
      if ((i + j) % 2) k.box(g, x - 11, -d + 4, z + 3, x + 11, d - 4, z + 20 + ((j * 5) % 8));
      else k.tube(g, x, 0, z + 3, z + 21, 7, 7, 9);
    }
  }
}
export function car(k: Kit) {
  for (const s of [-1, 1]) for (const y of [-68, 66]) k.wheel(s * 52, y, 15, 15, 13, "x");
  k.box("paintRed", -61, -100, 13, 61, 100, 36, { slim: 0 }).box("paintRed", -59, -98, 36, 59, 98, 46, { slim: 4 });
  k.box("glass", -52, -42, 46, 52, 60, 74, { slim: 11, top: "paintRed", k: 1.2 });
  for (const s of [-1, 1]) {
    k.bar("paintRed", [s * 50, -40, 46], [s * 41, -31, 74], 2).bar("paintRed", [s * 50, 58, 46], [s * 41, 49, 74], 2).bar("paintRed", [s * 51, 8, 46], [s * 41, 8, 74], 2);
    k.box("steel", s * 61 - 1.5, -10, 36, s * 61 + 1.5, 2, 39).ball("steel", s * 68, -34, 50, 5, 0.8, 7, 4).box("yellow", s * 44 - 8, 99, 25, s * 44 + 8, 101.5, 34).ball("shade", s * 42, -100, 28, 8, 1, 8, 4);
  }
  k.box("steel", -60, 100, 14, 60, 106, 22).box("steel", -60, -106, 14, 60, -100, 22).box("paper", -14, 100, 24, 14, 102, 33);
}
export function mower(k: Kit) {
  for (const s of [-1, 1]) for (const y of [-20, 20]) k.wheel(s * 22, y, 9, 9, 5, "x");
  k.box("paintRed", -20, -26, 9, 20, 26, 21, { slim: 2 }).box("iron", -11, -12, 21, 11, 12, 36, { slim: 2 }).tube("rubber", 0, 0, 36, 42, 8, 7, 10);
  for (const s of [-1, 1]) k.bar("iron", [s * 14, 22, 16], [s * 14, 58, 68], 1.6);
  k.bar("rubber", [-14, 58, 68], [14, 58, 68], 2.2);
}
export function vacuum(k: Kit) {
  k.box("plum", -16, -13, 2, 16, 13, 13, { slim: 2 }).box("plum", -9, -7, 13, 9, 7, 62, { lean: [0, 12], slim: 1 }).box("creamDark", -7, 8, 22, 7, 16, 50, { lean: [0, 8] }).bar("iron", [0, 13, 60], [0, 25, 92], 1.8).bar("rubber", [0, 25, 92], [0, 31, 88], 2.4);
}
export function trashBag(k: Kit) {
  k.ball("rubber", 0, 0, 17, 19, 0.92, 9, 5).tube("rubber", 0, 0, 32, 42, 3, 8, 7, { lid: null });
}
export function bin(k: Kit, m: Material = "binGreen") {
  k.box(m, -18, -18, 6, 18, 18, 62, { slim: -4 }).box(m, -24, -24, 62, 24, 25, 69).box(m, -16, -29, 63, 16, -24, 68).wheel(-19, -18, 7, 7, 5, "x").wheel(19, -18, 7, 7, 5, "x");
}
export function dogHouse(k: Kit) {
  k.box("paintRed", -36, -32, 0, 36, 32, 52).face("black", [-15, 32.6, 40], [15, 32.6, 40], [17, 32.6, 2], [-17, 32.6, 2]).face("paintCream", [-20, 32.3, 45], [20, 32.3, 45], [21, 32.3, 0], [-21, 32.3, 0]);
  for (const s of [-1, 1]) k.face("brick", [0, -39, 92], [0, 39, 92], [s * 46, 39, 46], [s * 46, -39, 46]).face("woodDark", [0, -39, 89], [0, 39, 89], [s * 46, 39, 43], [s * 46, -39, 43]);
  for (const y of [32, -32]) k.face("paintRed", [0, y, 88], [0, y, 88], [36, y, 50], [-36, y, 50]);
}
export function grill(k: Kit) {
  k.box("brick", -36, -26, 0, 36, 26, 46).face("black", [-20, 26.6, 30], [20, 26.6, 30], [20, 26.6, 6], [-20, 26.6, 6]).box("iron", -40, -29, 46, 40, 29, 52, { top: "coal" });
  for (let i = -3; i < 4; i++) k.bar("steel", [i * 11, -26, 54], [i * 11, 26, 54], 0.9);
  k.box("iron", -40, -33, 52, 40, -27, 84, { lean: [0, -6] }).box("woodLight", 40, -20, 42, 68, 20, 46).box("woodLight", -68, -20, 42, -40, 20, 46).bar("woodDark", [66, -18, 0], [66, -18, 42], 2).bar("woodDark", [-66, -18, 0], [-66, -18, 42], 2).bar("steel", [46, 0, 48], [64, 6, 48], 1.2);
}
export function mailbox(k: Kit) {
  k.box("woodDark", -4, -4, 0, 4, 4, 58).box("brass", -14, -22, 58, 14, 22, 76);
  for (let i = 0; i < 6; i++) {
    const p = (j: number, y: number): [number, number, number] => [-Math.cos((j / 6) * Math.PI) * 14, y, 76 + Math.sin((j / 6) * Math.PI) * 13];
    k.face("brass", p(i, -22), p(i, 22), p(i + 1, 22), p(i + 1, -22), false).face("brass", [0, 22, 76], [0, 22, 76], p(i, 22), p(i + 1, 22), false);
  }
  k.box("paintRed", 14, -8, 70, 16, -5, 96).box("paintRed", 14, -5, 88, 16, 8, 96).box("paper", -9, 18, 64, 9, 25, 74, { lean: [0, 3] });
}
export function fridge(k: Kit) {
  k.box("paintCream", -33, -22, 4, 33, 18, 148, { slim: 1 }).box("paintCream", -33, 17.5, 98, 33, 22, 147).box("paintCream", -33, 17.5, 6, 33, 22, 95).box("steel", -28, 22, 104, -24, 26, 128).box("steel", -28, 22, 56, -24, 26, 88).box("paintRed", 8, 22, 120, 16, 23, 128).box("yellow", 18, 22, 112, 24, 23, 118);
}
export function counter(k: Kit, w: number) {
  k.box("wood", -w, -22, 6, w, 18, 56).box("woodDark", -w, -20, 0, w, 14, 6).box("woodLight", -w - 1, -23, 56, w + 1, 22, 61);
  const n = Math.max(1, Math.round((2 * w) / 38));
  for (let i = 0; i < n; i++) {
    const a = -w + (i * 2 * w) / n;
    k.box("woodLight", a + 3, 17.5, 10, a + (2 * w) / n - 3, 19.5, 40).box("woodLight", a + 3, 17.5, 43, a + (2 * w) / n - 3, 19.5, 54).ball("brass", a + w / n, 20.5, 48, 1.8, 1, 6, 3);
  }
}
export function stove(k: Kit) {
  k.box("steel", -32, -22, 0, 32, 20, 61).face("glass", [-24, 20.6, 40], [24, 20.6, 40], [24, 20.6, 12], [-24, 20.6, 12], true, 1.3).bar("steel", [-24, 23, 44], [24, 23, 44], 1.6).box("iron", -30, -20, 61, 30, 18, 62.5);
  for (const [x, y] of [[-15, -9], [15, -9], [-15, 9], [15, 9]]) k.tube("rubber", x, y, 62.5, 64, 9, 9, 10).tube("steel", x, y, 64, 65, 4, 4, 8);
  for (const x of [-20, -7, 7, 20]) k.tube("rubber", x, 20, 50, 54, 2.6, 2.6, 7);
  k.tube("paintRed", -15, 9, 65, 82, 9, 10, 10).bar("iron", [-15, 9, 84], [-15, 9, 88], 1.6).bar("iron", [-25, 9, 78], [-31, 9, 80], 1.4);
}
export function hood(k: Kit) {
  k.box("steel", -33, -2, 104, 33, 34, 112).box("steel", -31, -2, 112, 31, 32, 132, { slim: 10 }).box("steel", -12, -2, 132, 12, 18, 176);
}
export function kitchenSink(k: Kit) {
  for (const [a, b, c, d] of [[-32, -14, 32, -10], [-32, 10, 32, 14], [-32, -10, -28, 10], [28, -10, 32, 10], [-2, -10, 2, 10]]) k.box("steel", a, b, 60, c, d, 63);
  k.face("glass", [-28, -10, 61.4], [28, -10, 61.4], [28, 10, 61.4], [-28, 10, 61.4], true, 2).tube("steel", 0, -15, 61, 80, 2, 1.8, 7).bar("steel", [0, -15, 79], [0, -2, 76], 1.8);
}
export function vegetables(k: Kit) {
  k.box("woodDark", -158, -66, 0, 158, 66, 10, { top: "soil" });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) {
    const x = -140 + i * 28, y = -42 + r * 42;
    if (r === 0) k.tube("carrot", x, y, 6, 14, 5, 6, 7).frond("leaf", x, y, 13, i * 50, 11, 3, 22, 10).frond("leaf", x, y, 13, i * 50 + 120, 11, 3, 22, 10).frond("leafDark", x, y, 13, i * 50 + 240, 11, 3, 22, 10);
    else if (r === 1) {
      k.bar("woodLight", [x, y, 8], [x, y, 52], 1);
      if (i % 2) k.ball("paintRed", x + 3, y + 3, 30, 5, 1, 7, 4).ball("paintRed", x - 4, y + 2, 42, 4.4, 1, 7, 4);
      k.frond("leaf", x, y, 26, i * 77, 13, 4, 10, 14).frond("leafDark", x, y, 38, i * 77 + 170, 13, 4, 10, 14);
    } else k.ball("leaf", x, y, 15, 10, 0.75, 8, 4).ball("leafOlive", x, y, 19, 6, 0.7, 7, 3);
  }
}

/** Drawers with brass knobs. */
export function dresser(k: Kit, w: number, d: number, h: number) {
  k.box("wood", -w, -d, 4, w, d - 2, h - 4).box("woodDark", -w + 3, -d + 2, 0, w - 3, d - 5, 4).box("woodLight", -w - 2, -d - 1, h - 4, w + 2, d + 1, h);
  const rows = 3, cols = w > 40 ? 2 : 1;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = -w + 4 + (j * (2 * w - 8)) / cols, b = -w + 4 + ((j + 1) * (2 * w - 8)) / cols, z = 7 + (i * (h - 13)) / rows;
    k.box("woodLight", a + 1, d - 2.5, z, b - 1, d, z + (h - 13) / rows - 2.5).ball("brass", (a + b) / 2, d + 1.4, z + (h - 13) / rows / 2 - 1, 1.9, 1, 6, 3);
  }
}

/** A bookcase full of books. This one takes its own place, because every shelf does. */
export function bookcase(k: Kit, x: number, y: number, w: number, d: number, h: number, rows: number) {
  k.at(x, y).box("woodDark", -w, -d, 0, w, -d + 3, h).box("wood", -w, -d, 0, -w + 4, d, h).box("wood", w - 4, -d, 0, w, d, h).box("woodLight", -w - 2, -d - 1, h, w + 2, d + 2, h + 4).box("wood", -w, -d, 0, w, d, 6);
  for (let i = 0; i < rows; i++) {
    const z = 6 + ((h - 6) * i) / rows;
    if (i) k.at(x, y).box("wood", -w + 4, -d + 2, z - 3, w - 4, d, z);
    k.at(x - w + 8, y, 0, z);
    books(k, Math.floor((2 * w - 18) / 5));
  }
}

/** A sculpted piece of furniture, and the carpenter's version that stands there until it arrives. `h` is its height, `deep` squeezes it. */
export type Decor = { model: string; x: number; y: number; z: number; h: number; turn: number; deep: number; spare: Batch };

/** A window with a deep frame. From inside you see the real sky, from outside a warm room. */
export function windowIn(k: Kit, panes: Batch, x: number, y: number, z: number, w: number, h: number, turn: number, outside = false) {
  k.at(x, y, turn);
  const z2 = z + h;
  if (outside) {
    k.face("lamp", [-w, 1.2, z2], [w, 1.2, z2], [w, 1.2, z], [-w, 1.2, z], false, 1.5).face("cream", [-w, 1.6, z2], [-w * 0.45, 1.6, z2], [-w * 0.7, 1.6, z], [-w, 1.6, z], false, 1.1).face("cream", [w * 0.45, 1.6, z2], [w, 1.6, z2], [w, 1.6, z], [w * 0.7, 1.6, z], false, 1.1);
    for (const s of [-1, 1]) {
      k.box("navy", s > 0 ? w + 6 : -w - 26, 0, z - 4, s > 0 ? w + 26 : -w - 6, 4, z2 + 4);
      for (let i = 0; i < 7; i++) k.box("navy", s > 0 ? w + 9 : -w - 23, 3.6, z + 2 + (i * h) / 7, s > 0 ? w + 23 : -w - 9, 6, z + 2 + ((i + 0.62) * h) / 7);
    }
  } else {
    const p = ([[-w, 1.2, z2], [w, 1.2, z2], [w, 1.2, z], [-w, 1.2, z]] as V3[]).map((v) => k.w(v)) as [V3, V3, V3, V3];
    panes.quad(p, [0, 0, 1, 0, 1, 1, 0, 1], [1, 1, 1, 1], [x, y]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box("gold", s * (w + 1) - 5 + (i - 1) * 9, 5 + (i % 2) * 3, z - 16, s * (w + 1) + 5 + (i - 1) * 9, 9 + (i % 2) * 3, z2 + 8);
    k.bar("brass", [-w - 22, 9, z2 + 11], [w + 22, 9, z2 + 11], 1.7).ball("brass", -w - 24, 9, z2 + 11, 4, 1, 12, 7).ball("brass", w + 24, 9, z2 + 11, 4, 1, 12, 7);
  }
  k.box("paintCream", -w - 6, 0, z - 6, w + 6, 7, z).box("paintCream", -w - 5, 0, z2, w + 5, 5, z2 + 6).box("paintCream", -w - 5, 0, z, -w, 4, z2).box("paintCream", w, 0, z, w + 5, 4, z2).box("paintCream", -1.8, 0, z, 1.8, 3.4, z2).box("paintCream", -w, 0, z + h * 0.52, w, 3.4, z + h * 0.52 + 3.4);
}
/** A lamp post for the street. */
export function streetLamp(k: Kit) {
  k.tube("iron", 0, 0, 0, 10, 10, 7, 12).tube("iron", 0, 0, 10, 208, 3.4, 2.6, 10).tube("iron", 0, 0, 206, 212, 11, 13, 12).tube("lamp", 0, 0, 212, 238, 9, 13, 12, { k: 1.9 }).tube("iron", 0, 0, 238, 250, 16, 3, 12);
}
/** Three cloths on top of each other. */
export function rug(k: Kit, w: number, d: number, m: Material, edge: Material, heart: Material) {
  k.box(edge, -w, -d, 0.2, w, d, 1.4).box(m, -w + 7, -d + 7, 1.4, w - 7, d - 7, 1.9).box(heart, -w * 0.5, -d * 0.45, 1.9, w * 0.5, d * 0.45, 2.3).box(m, -w * 0.4, -d * 0.32, 2.3, w * 0.4, d * 0.32, 2.6);
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) k.box("sheet", s * w + (s > 0 ? 0 : -5), -d + 2 + (i * (2 * d - 4)) / 16, 0.2, s * w + (s > 0 ? 5 : 0), -d + 2 + ((i + 0.5) * (2 * d - 4)) / 16, 0.9);
}
export function roundRug(k: Kit, rx: number, ry: number) {
  const ring = (m: Material, s: number, z: number) => {
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, b = ((i + 1) / 40) * Math.PI * 2;
      k.face(m, [0, 0, z], [0, 0, z], [Math.cos(b) * rx * s, Math.sin(b) * ry * s, z], [Math.cos(a) * rx * s, Math.sin(a) * ry * s, z], false);
    }
  };
  ring("gold", 1, 0.8);
  ring("navy", 0.94, 1.1);
  ring("red", 0.74, 1.4);
  ring("gold", 0.5, 1.7);
  ring("navy", 0.45, 2);
}
