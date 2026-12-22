/** Short effect films, drawn from above. */

import effects from "../effects.json";
import type { Game } from "../engine";
import type { Art, Ctx } from "./art";

const tinted = new Map<string, HTMLCanvasElement>();
/** A canvas cannot colour a picture while drawing it, so every colour gets its own copy of the row, once. */
export function film(art: Art, row: keyof typeof effects.rows, color: string): HTMLCanvasElement {
  const key = row + color;
  let copy = tinted.get(key);
  if (!copy) {
    copy = document.createElement("canvas");
    copy.width = effects.w;
    copy.height = effects.cell;
    const c = copy.getContext("2d")!;
    c.drawImage(art.fx, 0, -effects.rows[row] * effects.cell);
    if (color !== "#FFFFFF") {
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = color;
      c.fillRect(0, 0, copy.width, copy.height);
    }
    tinted.set(key, copy);
  }
  return copy;
}

export function frame(c: Ctx, strip: HTMLCanvasElement, n: number, x: number, y: number, w: number, h: number) {
  c.drawImage(strip, (n % 16) * effects.cell, 0, effects.cell, effects.cell, x - w / 2, y - h / 2, w, h);
}

export function shows(c: Ctx, art: Art, g: Game, floor: boolean) {
  for (const s of g.shows) {
    if (s.flat !== floor) continue;
    const n = Math.min(15, Math.floor((s.age / s.life) * 16));
    if (s.name !== "dust") c.globalCompositeOperation = "lighter";
    frame(c, film(art, s.name, s.color), n, s.x, s.flat ? s.y : s.y - s.z, s.size, s.flat ? s.size * 1.05 : s.size);
    c.globalCompositeOperation = "source-over";
  }
}

/** The grill burns until somebody cooks on it. */
export function fire(c: Ctx, art: Art, g: Game) {
  if (g.choresDone.includes("grill")) return;
  c.globalCompositeOperation = "lighter";
  frame(c, film(art, "fire", "#FFFFFF"), Math.floor(g.elapsed * 14), 562, 384, 62, 62);
  c.globalCompositeOperation = "source-over";
}
