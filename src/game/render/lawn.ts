/** Five thousand blades of grass, and the mower that erases them. */

import type { Game } from "../engine";
import { LAWN } from "../world";

const BLADES = 5200;
let tall: HTMLCanvasElement | null = null;
let owner: Game | null = null;
let cut = 0;

/** The overgrown lawn is painted once per evening; the mower erases it. */
export function lawn(g: Game): HTMLCanvasElement {
  if (!tall) {
    tall = document.createElement("canvas");
    tall.width = LAWN.w;
    tall.height = LAWN.h;
  }
  const c = tall.getContext("2d")!;
  if (owner !== g) {
    owner = g;
    cut = 0;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, LAWN.w, LAWN.h);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < BLADES; i++) {
      const y = 12 + ((LAWN.h - 14) * i) / BLADES, x = 6 + r() * (LAWN.w - 12), h = 9 + r() * 14;
      c.strokeStyle = ["#59722B", "#6E8B3A", "#7F9A3F", "#4C6526", "#8DA748"][Math.floor(r() * 5)];
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 9, y - h);
      c.stroke();
      if (r() < 0.012) {
        c.fillStyle = r() < 0.5 ? "#F2D24B" : "#FAF4E6";
        c.fillRect(x - 3, y - h - 4, 6, 6);
      }
    }
  }
  if (cut < g.mowTrail.length) {
    c.globalCompositeOperation = "destination-out";
    for (; cut < g.mowTrail.length; cut++) {
      const t = g.mowTrail[cut];
      c.beginPath();
      c.arc(t.x - LAWN.x, t.y - LAWN.y - 6, 58, 0, Math.PI * 2);
      c.fill();
    }
  }
  return tall;
}
