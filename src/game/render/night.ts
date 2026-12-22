/** Darkness with holes where there is light, and fireflies. */
import { PINGS } from "../content";
import type { Game } from "../engine";
import { BREAKER, LIGHTS } from "../world";
import type { Ctx } from "./art";

let dark: HTMLCanvasElement | null = null;

/** Night: a dark sheet with soft holes cut where there is light. */
export function night(c: Ctx, g: Game, cam: { x: number; y: number; w: number; h: number }) {
  const late = Math.max(0, Math.min(1, (g.time - 12) / 170));
  const cut = g.power > 0;
  const depth = cut ? 0.93 : late * 0.8;
  if (depth < 0.02) return;
  const k = 6;
  dark ??= document.createElement("canvas");
  const dw = Math.ceil(cam.w / k), dh = Math.ceil(cam.h / k);
  if (dark.width !== dw || dark.height !== dh) {
    dark.width = dw;
    dark.height = dh;
  }
  const d = dark.getContext("2d")!;
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, dw, dh);
  d.fillStyle = `rgba(30,17,20,${depth})`;
  d.fillRect(0, 0, dw, dh);
  d.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, power: number) => {
    const px = (x - cam.x) / k, py = (y - cam.y) / k, pr = r / k;
    if (px < -pr || py < -pr || px > dw + pr || py > dh + pr) return;
    const grad = d.createRadialGradient(px, py, 0, px, py, pr);
    grad.addColorStop(0, `rgba(0,0,0,${power})`);
    grad.addColorStop(0.55, `rgba(0,0,0,${power * 0.6})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = grad;
    d.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  };
  const glow: [number, number, number, string, number][] = [];
  for (const l of LIGHTS) {
    if (cut && l.kind !== "ember") continue;
    const flick = l.kind === "tv" ? 0.75 + Math.sin(g.elapsed * 7) * 0.13 + Math.sin(g.elapsed * 17) * 0.1 : l.kind === "ember" ? 0.85 + Math.sin(g.elapsed * 11) * 0.1 : 1;
    hole(l.x, l.y, l.r * 1.25, l.power * flick);
    glow.push([l.x, l.y, l.r * 0.8, l.kind === "tv" ? "255,236,190" : l.kind === "ember" ? "255,110,40" : "255,184,92", 0.17 * l.power * flick * late]);
  }
  hole(g.player.x, g.player.y - 50, cut ? 240 : 170, cut ? 0.9 : 0.55);
  if (cut) hole(BREAKER.x, BREAKER.y - 60, 90 + Math.sin(g.elapsed * 6) * 12, 0.8);
  for (const p of g.pings) hole(p.x, p.y, PINGS[p.tier].size * 1.6, 0.75);
  for (const v of [g.van, g.truck, ...g.cars]) if (v) hole(v.x + 260, 1480, 230, 0.7);
  c.drawImage(dark, cam.x, cam.y, dw * k, dh * k);
  c.globalCompositeOperation = "lighter";
  for (const [x, y, r, color, a] of glow) {
    if (a < 0.01 || x + r < cam.x || y + r < cam.y || x - r > cam.x + cam.w || y - r > cam.y + cam.h) continue;
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${color},${a})`);
    grad.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = grad;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Fireflies over the lawns.
  for (let i = 0; i < 26; i++) {
    const x = ((i * 397) % 760) + (i % 3 === 0 ? 1580 : 60) + Math.sin(g.elapsed * 0.5 + i) * 40;
    const y = (i % 3 === 0 ? 1230 + ((i * 53) % 100) : 480 + ((i * 211) % 800)) + Math.cos(g.elapsed * 0.7 + i * 2) * 26;
    const a = Math.max(0, Math.sin(g.elapsed * 1.6 + i * 1.7)) * late;
    if (a < 0.05) continue;
    const grad = c.createRadialGradient(x, y, 0, x, y, 13);
    grad.addColorStop(0, `rgba(255,226,120,${a})`);
    grad.addColorStop(1, "rgba(255,200,80,0)");
    c.fillStyle = grad;
    c.fillRect(x - 13, y - 13, 26, 26);
  }
  c.globalCompositeOperation = "source-over";
}
