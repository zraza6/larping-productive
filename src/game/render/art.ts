/** Loading pictures and drawing sprites from the atlas. */
import atlas from "../atlas.json";
import type { HeroId } from "../content";

export type Art = { map: HTMLImageElement; atlas: HTMLImageElement; hero: HTMLImageElement };
export type View = { width: number; height: number; dpr: number; touch: boolean };
export type Ctx = CanvasRenderingContext2D;
const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;

function image(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

let shared: Promise<[HTMLImageElement, HTMLImageElement]> | null = null;
const heroes = new Map<HeroId, Promise<HTMLImageElement>>();

export async function loadArt(hero: HeroId): Promise<Art> {
  // Phones get the lighter map: same picture, a third of the memory.
  const small = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 700;
  shared ??= Promise.all([image(small ? "/art/map-small.webp" : "/art/map.webp"), image("/art/atlas.webp")]);
  if (!heroes.has(hero)) heroes.set(hero, image(`/art/hero-${hero}.webp`));
  const [[map, sheet], sprite] = await Promise.all([shared, heroes.get(hero)!]);
  return { map, atlas: sheet, hero: sprite };
}

/** Draws a sprite standing on (x, y). */
export function sprite(c: Ctx, art: Art, name: string, x: number, y: number, size: number, flip = false, sx = 1, sy = 1, byHeight = false) {
  const r = RECTS[name];
  if (!r) return;
  const s = size / (byHeight ? r[3] : Math.max(r[2], r[3]));
  const w = r[2] * s * sx, h = r[3] * s * sy;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.drawImage(art.atlas, r[0], r[1], r[2], r[3], -w / 2, -h, w, h);
  c.restore();
}

export function shadow(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.fillStyle = "rgba(40,28,20,.28)";
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}
