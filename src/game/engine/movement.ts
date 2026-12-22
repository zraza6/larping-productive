/** Walls, furniture, and what is close enough to use. */

import { HELPERS, chore, type ChoreId } from "../content";
import { BINS, BLOCKS, BREAKER, STAIRS, TORCH, onGrass, spotOf, upstairs } from "../world";
import { PARKED } from "./drive";
import { DOG_STOPS } from "./tasks";
import { bossPhase, legitLeft, type Game, type Pet } from "./state";

export type Station = { kind: "chore" | "helper" | "mirror" | "breaker" | "van" | "torch"; id: string; name: string; icon: string; x: number; y: number };

/** How wide you are. Narrow enough for every door. */
export const BODY = 12;
export const open = (x: number, y: number, r = BODY) => !BLOCKS.some(([x1, y1, x2, y2]) => Math.hypot(x - Math.max(x1, Math.min(x, x2)), y - Math.max(y1, Math.min(y, y2))) < r);

/** Walked into a corner? Slip around the side that is open, the way a person would. */
export function slip(p: { x: number; y: number }, dx: number, dy: number, step: number) {
  for (const far of [8, 16, 24, 32, 42]) for (const s of [1, -1]) {
    const x = p.x - dy * s * far, y = p.y + dx * s * far;
    if (!open(x, y) || !open(x + dx * 16, y + dy * 16)) continue;
    p.x -= dy * s * Math.min(far, step);
    p.y += dx * s * Math.min(far, step);
    return collide(p, BODY);
  }
}

/** At the desk nothing may bother you. The game is hard enough without that. */
export const atWork = (g: Game) => !!g.duel || (nearDesk(g) && g.blocked <= 0 && bossPhase(g) < 3);

export function collide(p: { x: number; y: number }, r: number) {
  for (const [x1, y1, x2, y2] of BLOCKS) {
    const nx = Math.max(x1, Math.min(p.x, x2)), ny = Math.max(y1, Math.min(p.y, y2));
    const dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > 0) {
      p.x = nx + (dx / d) * r;
      p.y = ny + (dy / d) * r;
    } else {
      const m = Math.min(p.x - x1, x2 - p.x, p.y - y1, y2 - p.y);
      if (m === p.x - x1) p.x = x1 - r;
      else if (m === x2 - p.x) p.x = x2 + r;
      else if (m === p.y - y1) p.y = y1 - r;
      else p.y = y2 + r;
    }
  }
}

export const nearDesk = (g: Game) => {
  const s = spotOf(g.plan.task);
  return Math.hypot(g.player.x - s.x, g.player.y - s.y) < 122;
};
export const atBins = (g: Game) => g.task?.id === "trash" && Math.hypot(BINS.x - g.player.x, BINS.y - g.player.y) < 90;
export const nearPet = (g: Game, p: Pet) => Math.hypot(p.x - g.player.x, p.y - g.player.y) < 72;

/** Everything green, plus the mirror. Red things are not here: they come to you. */
export function stations(g: Game): Station[] {
  if (g.task) return [];
  const list: Station[] = [];
  for (const id of legitLeft(g)) {
    const c = chore(id);
    list.push({ kind: "chore", id, name: c.name, icon: c.icon, x: c.x, y: c.y });
  }
  for (const h of HELPERS) if (!g.helpers.includes(h.id)) list.push({ kind: "helper", ...h });
  const mirror = chore("mirror");
  if (!legitLeft(g).includes("mirror")) list.push({ kind: "mirror", id: "mirror", name: "Look at yourself", icon: "towel", x: mirror.x, y: mirror.y });
  if (g.power > 0) list.push({ kind: "breaker", id: "breaker", name: "Lights on", icon: "bolt-z", ...BREAKER });
  if (g.van && g.van.x < 1490 && !g.van.served) list.push({ kind: "van", id: "van", name: "Ice cream!", icon: "car-ice", x: g.van.x, y: 1405 });
  if (!g.torch) list.push({ kind: "torch", id: "torch", name: "Take the flashlight", icon: "torch", ...TORCH });
  return list;
}

export function nearest(g: Game): Station | null {
  let best: Station | null = null, dist = 80;
  for (const s of stations(g)) {
    const d = Math.hypot(s.x - g.player.x, s.y - g.player.y);
    if (d < dist) [best, dist] = [s, d];
  }
  return best;
}

/** What the action button would do right now. */
export function actionLabel(g: Game): string {
  if (g.grab) return "Shake it off!";
  if (g.trance || g.duel) return "";
  if (atBins(g)) return "Throw it out";
  if (g.task) return "";
  if (nearDesk(g) && bossPhase(g) < 3) return g.catOnDesk ? "Move the cat" : g.power > 0 || g.blocked > 0 ? "" : "WORK!";
  const s = nearest(g);
  if (s) return s.name;
  if (nearPet(g, g.dog)) return "Pet Biscuit";
  if (nearPet(g, g.cat)) return "Pet Pixel";
  if (onGrass(g.player.x, g.player.y) && g.feels > 0 && g.grassCooldown <= 0) return "Hold: touch grass";
  return "";
}

/** Where the green footprints lead: the one thing to do next. */
export function objective(g: Game): { x: number; y: number; icon: string } | null {
  const p = g.player, t = g.task;
  if (g.phase === "drive") return { x: PARKED.x, y: PARKED.y + 60, icon: "key" };
  if (t?.id === "trash") return { ...BINS, icon: "trash" };
  if (t?.id === "dog") return { ...DOG_STOPS[t.stop], icon: "ball" };
  if (t?.id === "vacuum") return t.bunnies[0] ? { ...closest(t.bunnies, p), icon: "bunny" } : null;
  if (t) return null;
  if (bossPhase(g) === 3) return { x: g.boss.x, y: g.boss.y, icon: "boss-run0" };
  if (g.power > 0) return g.torch ? { ...BREAKER, icon: "bolt-z" } : { ...TORCH, icon: "torch" };
  const left = legitLeft(g).map((id: ChoreId) => chore(id));
  const urgent = left.find((c) => c.id === "trash" && !g.truckDone);
  if (urgent) return urgent;
  // Work first. Chores are for when he will not let you.
  const { x, y } = spotOf(g.plan.task), desk = { x, y, icon: "fx-paper" };
  if (g.blocked <= 0) return desk;
  const friend = HELPERS.find((h) => h.id === "friend" && !g.helpers.includes(h.id));
  return left.length ? closest(left, p) : friend ?? desk;
}

function closest<T extends { x: number; y: number }>(list: T[], p: { x: number; y: number }): T {
  // The other floor starts at the other end of the stairs.
  const here = STAIRS[Number(upstairs(p))], there = STAIRS[Number(!upstairs(p))];
  const d = (q: T) => (upstairs(q) === upstairs(p) ? Math.hypot(q.x - p.x, q.y - p.y) : Math.hypot(here.x - p.x, here.y - p.y) + Math.hypot(q.x - there.x, q.y - there.y));
  return list.reduce((a, b) => (d(a) <= d(b) ? a : b));
}

export function movePet(p: Pet, dt: number, speed: number, pick: () => [number, number]) {
  p.happy = Math.max(0, p.happy - dt);
  const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
  p.moving = d > 8 && p.happy <= 0;
  if (p.moving) {
    p.x += (dx / d) * Math.min(d, speed * dt);
    p.y += (dy / d) * Math.min(d, speed * dt);
    if (Math.abs(dx) > 4) p.facing = Math.sign(dx);
  } else if ((p.wait -= dt) <= 0) {
    [p.tx, p.ty] = pick();
    p.wait = 2 + Math.random() * 5;
  }
}
