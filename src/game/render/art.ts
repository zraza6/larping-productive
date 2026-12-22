/** Loading pictures and drawing sprites from the atlas. */

import atlas from "../atlas.json";
import type { HeroId } from "../content";

export type Art = { map: HTMLImageElement; atlas: HTMLImageElement; hero: HTMLImageElement; act: HTMLImageElement; fx: HTMLImageElement; up?: HTMLImageElement };
export type View = { width: number; height: number; dpr: number; touch: boolean };
export type Ctx = CanvasRenderingContext2D;
export type Cam = { x: number; y: number; w: number; h: number; zoom: number };
export const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;
export const GREEN = "#8FCB4F";
export const RED = "#E5503C";
export const INK = "#2F2A24";
export const CREAM = "#FAF4E6";
export const GOLD = "#FFD27A";

function image(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

const cache = new Map<string, Promise<HTMLImageElement>>();
export const once = (src: string) => {
  if (!cache.has(src)) cache.set(src, image(src));
  return cache.get(src)!;
};

export async function loadArt(hero: HeroId): Promise<Art> {
  // Phones get the lighter map: same picture, a third of the memory.
  const small = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 700;
  const [map, sheet, walk, act, fx] = await Promise.all([
    once(small ? "/art/map-small.webp" : "/art/map.webp"), once("/art/atlas.webp"), once(`/art/hero-${hero}.webp`), once(`/art/act-${hero}.webp`), once("/art/effects.webp"),
  ]);
  const art: Art = { map, atlas: sheet, hero: walk, act, fx };
  // Nobody starts upstairs, so that picture may arrive a little later.
  void once(small ? "/art/map-up-small.webp" : "/art/map-up.webp").then((up) => (art.up = up)).catch(() => undefined);
  return art;
}

/** Some people get sick from shaking pictures and flashes. Their system says so. */
let still: MediaQueryList | null = null;
export const calm = () => (still ??= matchMedia("(prefers-reduced-motion: reduce)")).matches;

/** Draws a sprite standing on (x, y). `size` is its longest side, or its height when `tall` is set. */
export function sprite(
  c: Ctx, art: Art, name: string, x: number, y: number, size: number,
  o: { flip?: boolean; sx?: number; sy?: number; tall?: boolean; spin?: number } = {},
) {
  const r = RECTS[name];
  if (!r) return;
  const s = size / (o.tall ? r[3] : Math.max(r[2], r[3])), w = r[2] * s * (o.sx ?? 1), h = r[3] * s * (o.sy ?? 1);
  c.save();
  c.translate(x, y);
  if (o.flip) c.scale(-1, 1);
  if (o.spin) {
    c.translate(0, -h / 2);
    c.rotate(o.spin);
    c.translate(0, h / 2);
  }
  c.drawImage(art.atlas, r[0], r[1], r[2], r[3], -w / 2, -h, w, h);
  c.restore();
}

export function shadow(c: Ctx, x: number, y: number, rx: number, ry: number, alpha = 0.28) {
  c.fillStyle = `rgba(40,28,20,${alpha})`;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

export function tag(c: Ctx, text: string, x: number, y: number, fill: string, color: string, size: number, edge = "") {
  c.font = `800 ${size}px Nunito, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(text).width + size * 1.2, h = size * 1.8;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, size * 0.45);
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = size * 0.18;
    c.stroke();
  }
  c.fillStyle = color;
  c.fillText(text, x, y + size * 0.05);
}

/** Text with a thick outline, for everything that has to be read in a fight. */
export function shout(c: Ctx, text: string, x: number, y: number, size: number, fill: string, edge: string, font = "Nunito, system-ui, sans-serif") {
  c.font = `900 ${size}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 0.28;
  c.strokeStyle = edge;
  c.strokeText(text, x, y);
  c.fillStyle = fill;
  c.fillText(text, x, y);
}
