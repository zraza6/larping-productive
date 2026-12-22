import atlas from "./atlas.json";
import { NOTES, PINGS, type HeroId } from "./content";
import {
  DOG_STOPS, EVENING_MINUTES, PULSE_RADIUS, actionLabel, finished, nearDesk, nearest, stations, stepName, type Game,
} from "./engine";
import { BINS, BREAKER, CROWN, CROWN_BASE, DESK, H, LAWN, LIGHTS, W } from "./world";

export type Art = { map: HTMLImageElement; atlas: HTMLImageElement; hero: HTMLImageElement };
export type View = { width: number; height: number; dpr: number; touch: boolean };
type Ctx = CanvasRenderingContext2D;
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
function sprite(c: Ctx, art: Art, name: string, x: number, y: number, size: number, flip = false, sx = 1, sy = 1, byHeight = false) {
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

function shadow(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.fillStyle = "rgba(40,28,20,.28)";
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

const FOOT = 0.955;
function hero(c: Ctx, art: Art, g: Game) {
  const p = g.player, cw = art.hero.width / 4, ch = art.hero.height / 3, h = 124, w = (h * cw) / ch;
  const row = p.dir === "down" ? 0 : p.dir === "side" ? 1 : 2;
  const col = p.walking ? [1, 2, 3, 2][Math.floor(p.step) % 4] : 0;
  shadow(c, p.x, p.y + 2, 24, 9);
  c.save();
  c.translate(p.x + (g.grab ? Math.sin(g.elapsed * 55) * 3.5 : 0), p.y + 5 - (p.walking ? Math.abs(Math.sin(p.step * Math.PI * 0.5)) * 3 : 0));
  const breathe = p.walking ? 1 : 1 + Math.sin(g.elapsed * 2.4) * 0.008;
  c.scale(p.dir === "side" && p.facing < 0 ? -1 : 1, breathe);
  c.drawImage(art.hero, col * cw, row * ch, cw, ch, -w / 2, -h * FOOT, w, h);
  c.restore();
  if (g.task?.id === "trash") sprite(c, art, "trash", p.x + (p.dir === "side" ? -p.facing * 26 : 26), p.y + 2, 50, false, 1, 1 + Math.sin(p.step * 2) * 0.05);
}

function project(c: Ctx, art: Art, g: Game) {
  if (finished(g)) return;
  const left = g.steps - g.done, share = left / g.steps;
  const mood = g.working ? (share < 0.35 ? "cry" : "worry") : left <= 1 ? "tiny" : g.ignored > 38 ? "angry" : Math.sin(g.elapsed * 0.7) > 0.2 ? "look" : "smug";
  const height = 96 + Math.min(12, left) * 11 + (mood === "angry" ? 14 : 0);
  const beat = Math.sin(g.elapsed * (g.working ? 9 : 2.2)) * (g.working ? 0.025 : 0.018);
  const x = DESK.x + (g.working ? Math.sin(g.elapsed * 38) * 1.6 : 0);
  shadow(c, DESK.x, DESK.y + 4, height * 0.4, 16);
  sprite(c, art, `proj-${mood}`, x, DESK.y + 10, height, false, 1 - beat, 1 + beat, true);
}

function petSprite(c: Ctx, art: Art, kind: "dog" | "cat", p: Game["dog"], t: number, size: number) {
  const name = p.happy > 0 && kind === "dog" ? "dog-sit" : p.moving ? `${kind}${1 + (Math.floor(t * 7) % 2)}` : kind === "dog" ? "dog-sit" : "cat0";
  shadow(c, p.x, p.y, size * 0.36, 7);
  sprite(c, art, name, p.x, p.y + 4, size, p.facing < 0, 1, 1 + (p.happy > 0 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0));
}

let tall: HTMLCanvasElement | null = null;
let tallOwner: Game | null = null;
let trailAt = 0;

/** The overgrown lawn is painted once per evening; the mower erases it. */
function lawn(g: Game): HTMLCanvasElement {
  if (!tall) {
    tall = document.createElement("canvas");
    tall.width = LAWN.w;
    tall.height = LAWN.h;
  }
  const c = tall.getContext("2d")!;
  if (tallOwner !== g) {
    tallOwner = g;
    trailAt = 0;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, LAWN.w, LAWN.h);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) {
      const y = 12 + ((LAWN.h - 14) * i) / 5200, x = 6 + r() * (LAWN.w - 12), h = 9 + r() * 14;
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
  if (trailAt < g.mowTrail.length) {
    c.globalCompositeOperation = "destination-out";
    for (; trailAt < g.mowTrail.length; trailAt++) {
      const t = g.mowTrail[trailAt];
      c.beginPath();
      c.arc(t.x - LAWN.x, t.y - LAWN.y - 6, 50, 0, Math.PI * 2);
      c.fill();
    }
  }
  return tall;
}

let dark: HTMLCanvasElement | null = null;

/** Night: a dark sheet with soft holes cut where there is light. */
function night(c: Ctx, g: Game, cam: { x: number; y: number; w: number; h: number }) {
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

let camera = { x: 1465, y: 800, ready: false };
export function resetCamera() {
  camera = { x: 1465, y: 800, ready: false };
}

export function render(c: Ctx, g: Game, art: Art, view: View, dt: number) {
  const zoom = Math.max(0.6, Math.min(2.2, Math.sqrt((view.width * view.height) / 690000)));
  const vw = view.width / zoom, vh = view.height / zoom;
  const tx = g.player.x + (g.player.walking && g.player.dir === "side" ? g.player.facing * 50 : 0), ty = g.player.y - 46;
  if (!camera.ready) camera = { x: tx, y: ty, ready: true };
  const ease = 1 - Math.exp(-dt * 5);
  camera.x += (tx - camera.x) * ease;
  camera.y += (ty - camera.y) * ease;
  const clampAxis = (v: number, size: number, max: number) => (size >= max ? (max - size) / 2 : Math.max(0, Math.min(max - size, v - size / 2)));
  const shake = g.shake * 16;
  const cam = {
    x: clampAxis(camera.x, vw, W) + (Math.random() - 0.5) * shake, y: clampAxis(camera.y, vh, H) + (Math.random() - 0.5) * shake, w: vw, h: vh,
  };
  const scale = zoom * view.dpr;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#1C1915";
  c.fillRect(0, 0, view.width * view.dpr, view.height * view.dpr);
  c.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "medium";
  c.drawImage(art.map, 0, 0, W, H);
  c.drawImage(lawn(g), LAWN.x, LAWN.y);

  if (g.task?.id === "dog") {
    const s = DOG_STOPS[g.task.stop];
    if (s) ring(c, s.x, s.y, g.elapsed, "#E8C547");
  }
  if (g.task?.id === "trash") ring(c, BINS.x, BINS.y, g.elapsed, "#7C9A4E");
  if (g.pulse > 0) {
    const k = 1 - g.pulse / 0.45;
    c.fillStyle = `rgba(250,244,230,${0.22 * (1 - k)})`;
    c.strokeStyle = `rgba(250,244,230,${1 - k})`;
    c.lineWidth = 12 * (1 - k) + 2;
    c.beginPath();
    c.ellipse(g.player.x, g.player.y - 20, PULSE_RADIUS * k, PULSE_RADIUS * k * 0.8, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Everything that stands on the floor, back to front.
  const p = g.player;
  const things: { y: number; draw: () => void }[] = [
    { y: p.y, draw: () => hero(c, art, g) },
    { y: DESK.y, draw: () => project(c, art, g) },
    { y: g.dog.y, draw: () => petSprite(c, art, "dog", g.dog, g.elapsed, 82) },
  ];
  if (g.catOnDesk) things.push({ y: 340, draw: () => sprite(c, art, "cat-nap", 1868, 338, 74, false, 1, 1 + Math.sin(g.elapsed * 2) * 0.03) });
  else things.push({ y: g.cat.y, draw: () => petSprite(c, art, "cat", g.cat, g.elapsed, 74) });
  if (g.task?.id === "mow") {
    const side = p.dir === "side", dx = side ? p.facing * 58 : 0, dy = p.dir === "down" ? 46 : p.dir === "up" ? -26 : 4;
    const rattle = p.walking ? Math.sin(g.elapsed * 60) * 1.4 : 0;
    things.push({ y: p.y + (p.dir === "up" ? -4 : 6), draw: () => sprite(c, art, side ? "mower" : "mower-back", p.x + dx, p.y + dy + rattle, side ? 104 : 88, p.facing < 0 && side) });
  } else if (!g.choresDone.includes("mow")) things.push({ y: 640, draw: () => { shadow(c, 700, 640, 40, 9); sprite(c, art, "mower", 700, 644, 100); } });
  if (g.task?.id === "vacuum") {
    const f = p.facing;
    things.push({ y: p.y + 3, draw: () => sprite(c, art, "vacuum", p.x + f * 40, p.y + 8, 96, f < 0) });
    for (const b of g.task.bunnies) things.push({ y: b.y, draw: () => { shadow(c, b.x, b.y, 13, 5); sprite(c, art, "bunny", b.x, b.y + 3 - Math.abs(Math.sin(g.elapsed * 6 + b.x)) * 9, 38, b.x < p.x); } });
  } else if (!g.choresDone.includes("vacuum")) things.push({ y: 880, draw: () => sprite(c, art, "vacuum", 1268, 884, 84) });
  if (g.task?.id !== "trash" && !g.choresDone.includes("trash")) things.push({ y: 950, draw: () => sprite(c, art, "trash", 1664, 954, 50) });
  NOTES.forEach((n, i) => {
    if (!g.notes[i]) things.push({ y: n.y, draw: () => sprite(c, art, "note", n.x, n.y + 4, 24, false, 1, 1 + Math.sin(g.elapsed * 3 + i) * 0.08) });
  });
  for (const v of g.cars) things.push({ y: 1505, draw: () => sprite(c, art, v.sprite, v.x, 1518 + Math.sin(g.elapsed * 20) * 0.8, 290) });
  if (g.van) things.push({ y: 1504, draw: () => sprite(c, art, "car-ice", g.van!.x, 1518, 300) });
  if (g.truck) things.push({ y: 1506, draw: () => sprite(c, art, "car-truck", g.truck!.x, 1520 + Math.sin(g.elapsed * 26) * 1.2, 380) });
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());

  // The oak covers whoever hides behind it, but never completely.
  if (p.y < CROWN_BASE && p.x < 480) {
    c.save();
    c.beginPath();
    CROWN.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip();
    c.globalAlpha = 0.72;
    c.drawImage(art.map, 0, 0, W, H);
    c.restore();
  }

  night(c, g, cam);

  // Small markers over the things you can use.
  const near = nearest(g), px = 1 / zoom;
  for (const s of stations(g)) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d > 430) continue;
    const on = near?.id === s.id, y = s.y - 118 + Math.sin(g.elapsed * 3 + s.x) * 5, r = on ? 11 : 7;
    c.globalAlpha = Math.min(1, (430 - d) / 160);
    c.fillStyle = "#2F2A24";
    diamond(c, s.x, y, r + 4);
    c.fillStyle = s.kind === "breaker" || s.kind === "van" ? "#D9682E" : on ? "#FAF4E6" : "#E8C547";
    diamond(c, s.x, y, r);
    c.globalAlpha = 1;
  }

  for (const q of g.pings) {
    const kind = PINGS[q.tier];
    if (q.warn > 0) continue;
    const flap = Math.floor(q.age * (6 + q.tier * 2)) % 2 ? "b" : "a";
    sprite(c, art, `ping${q.tier}${flap}`, q.x, q.y + kind.size / 2 + Math.sin(q.age * 5) * 4, kind.size * 1.35, q.vx < 0 && q.tier < 2);
    tag(c, q.text, q.x, q.y + kind.size / 2 + 18, kind.color, q.tier === 0 || q.tier === 1 ? "#2F2A24" : "#FAF4E6", 13 * px);
  }

  for (const q of g.particles) {
    c.globalAlpha = Math.min(1, (1 - q.age / q.life) * 1.6);
    if (q.sprite) sprite(c, art, q.sprite, q.x, q.y + q.size / 2, q.size);
    else {
      c.fillStyle = q.color;
      c.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
  }
  c.globalAlpha = 1;

  if (!finished(g)) {
    const y = DESK.y - 128 - Math.min(12, g.steps - g.done) * 10;
    if (Math.hypot(p.x - DESK.x, p.y - DESK.y) < 520) tag(c, g.plan.project, DESK.x, y, "#7A3B2E", "#FAF4E6", 15 * px);
    if (g.work > 0) {
      const w = 170 * px;
      c.fillStyle = "#2F2A24";
      c.fillRect(DESK.x - w / 2 - 3 * px, y + 16 * px, w + 6 * px, 16 * px);
      c.fillStyle = g.flow > 0.95 ? "#E8C547" : "#7C9A4E";
      c.fillRect(DESK.x - w / 2, y + 19 * px, w * Math.min(1, g.work), 10 * px);
      if (g.working) tag(c, `${stepName(g)}  ·  flow ×${(1 + g.flow).toFixed(1)}`, DESK.x, y + 48 * px, "#FAF4E6", "#2F2A24", 13 * px);
    }
  }
  if (g.grass > 0) {
    c.strokeStyle = "#E8C547";
    c.lineWidth = 7;
    c.beginPath();
    c.arc(p.x, p.y - 55, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.grass);
    c.stroke();
  }
  const label = actionLabel(g);
  if (label && !g.working && !g.grab && g.phase === "play") tag(c, view.touch ? label : `E  ${label}`, p.x, p.y - 142, nearDesk(g) ? "#3A4B2A" : "#2F2A24", "#FAF4E6", 15 * px);
  if (g.grab) grabbed(c, art, g, px);

  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 ${17 * px}px Inter, system-ui, sans-serif`;
  for (const f of g.floaters) {
    c.globalAlpha = Math.min(1, (2 - f.age) * 1.5);
    c.lineWidth = 5 * px;
    c.lineJoin = "round";
    c.strokeStyle = f.good ? "#2F3D22" : "#5A2219";
    c.strokeText(f.text, f.x, f.y - f.age * 34);
    c.fillStyle = "#FAF4E6";
    c.fillText(f.text, f.x, f.y - f.age * 34);
  }
  c.globalAlpha = 1;
  edges(c, art, g, view, cam, zoom);
}

function ring(c: Ctx, x: number, y: number, t: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 6;
  const k = (t * 0.9) % 1;
  for (const [r, a] of [[44, 1], [44 + k * 40, 1 - k]]) {
    c.globalAlpha = a;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function diamond(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.fill();
}

function tag(c: Ctx, text: string, x: number, y: number, fill: string, color: string, size: number) {
  c.font = `700 ${size}px Inter, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(text).width + size * 1.2, h = size * 1.75;
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, size * 0.35);
  c.fill();
  c.fillStyle = color;
  c.fillText(text, x, y + size * 0.05);
}

function grabbed(c: Ctx, art: Art, g: Game, px: number) {
  const { tier, presses, left } = g.grab!, kind = PINGS[tier], p = g.player;
  const wob = Math.sin(g.elapsed * 30) * 5;
  sprite(c, art, `ping${tier}${Math.floor(g.elapsed * 12) % 2 ? "a" : "b"}`, p.x + wob, p.y - 70 + kind.size * 0.4, kind.size * 1.35);
  c.strokeStyle = "rgba(47,42,36,.6)";
  c.lineWidth = 9;
  c.beginPath();
  c.arc(p.x, p.y - 62, 74, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = kind.color;
  c.beginPath();
  c.arc(p.x, p.y - 62, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left / kind.hold));
  c.stroke();
  for (let i = 0; i < kind.mash; i++) {
    c.fillStyle = i < presses ? "#7C9A4E" : "#FAF4E6";
    c.strokeStyle = "#2F2A24";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(p.x + (i - (kind.mash - 1) / 2) * 24 * px, p.y - 160, 8 * px, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}

/** Arrows at the edge of the screen: where to go, and what is coming at you. */
function edges(c: Ctx, art: Art, g: Game, view: View, cam: { x: number; y: number }, zoom: number) {
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const point = (wx: number, wy: number, color: string, icon: string, size: number, always = false) => {
    const sx = (wx - cam.x) * zoom, sy = (wy - cam.y) * zoom;
    const inside = sx > 30 && sy > 90 && sx < view.width - 30 && sy < view.height - 60;
    if (inside && !always) return;
    const x = Math.max(44, Math.min(view.width - 44, sx)), y = Math.max(140, Math.min(view.height - 130, sy));
    c.fillStyle = color;
    c.strokeStyle = "#2F2A24";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const a = Math.atan2(sy - y, sx - x);
    if (!inside) {
      c.beginPath();
      c.moveTo(x + Math.cos(a) * (size + 14), y + Math.sin(a) * (size + 14));
      c.lineTo(x + Math.cos(a + 0.45) * (size + 2), y + Math.sin(a + 0.45) * (size + 2));
      c.lineTo(x + Math.cos(a - 0.45) * (size + 2), y + Math.sin(a - 0.45) * (size + 2));
      c.closePath();
      c.fill();
    }
    sprite(c, art, icon, x, y + size * 0.72, size * 1.45);
  };
  if (g.phase !== "play") return;
  if (g.task?.id === "trash") point(BINS.x, BINS.y - 40, "#7C9A4E", "trash", 21);
  else if (g.task?.id === "dog" && DOG_STOPS[g.task.stop]) point(DOG_STOPS[g.task.stop].x, DOG_STOPS[g.task.stop].y, "#E8C547", "ball", 21);
  else if (g.task?.id === "vacuum" && g.task.bunnies[0]) point(g.task.bunnies[0].x, g.task.bunnies[0].y, "#E8C547", "bunny", 21);
  else if (g.task?.id === "mow") point(LAWN.x + LAWN.w / 2, LAWN.y + LAWN.h / 2, "#7C9A4E", "mower", 21);
  else if (!finished(g)) point(DESK.x, DESK.y - 60, "#7A3B2E", "proj-smug", 21);
  if (g.power > 0) point(BREAKER.x, BREAKER.y, "#E8C547", "bolt-z", 19);
  if (g.van && !g.van.served && g.van.stay > 0) point(1465, 1400, "#FAF4E6", "car-ice", 21);
  for (const q of g.pings) {
    if (q.warn > 0 && Math.sin(g.elapsed * 22) > -0.3) point(q.x, q.y, "#B3382C", "ping3a", 27, true);
  }
  // Midnight creeps in from the sides.
  const danger = Math.max(0, (g.time - EVENING_MINUTES + 45) / 45);
  if (danger > 0 && g.mode !== "chill") {
    const grad = c.createRadialGradient(view.width / 2, view.height / 2, Math.min(view.width, view.height) * 0.42, view.width / 2, view.height / 2, Math.max(view.width, view.height) * 0.62);
    grad.addColorStop(0, "rgba(122,40,30,0)");
    grad.addColorStop(1, `rgba(122,40,30,${danger * (0.45 + Math.sin(g.elapsed * 5) * 0.12)})`);
    c.fillStyle = grad;
    c.fillRect(0, 0, view.width, view.height);
  }
}
