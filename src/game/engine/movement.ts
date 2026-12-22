/** Walls, furniture and what is close enough to touch. */
import { CHORES, SPOTS } from "../content";
import { BINS, BLOCKS, BREAKER, DESK, onGrass } from "../world";
import { finished, type Game, type Pet, type Station } from "./state";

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

export const nearDesk = (g: Game) => Math.hypot(g.player.x - DESK.x, g.player.y - DESK.y) < 118;
export const atBins = (g: Game) => g.task?.id === "trash" && Math.hypot(BINS.x - g.player.x, BINS.y - g.player.y) < 90;

export function stations(g: Game): Station[] {
  if (g.task) return [];
  const list: Station[] = [];
  for (const c of CHORES) if (!g.choresDone.includes(c.id) || c.id === "mirror") list.push({ kind: "chore", id: c.id, name: c.name, x: c.x, y: c.y });
  for (const s of SPOTS) if (!g.spotsDone.includes(s.id)) list.push({ kind: "spot", id: s.id, name: s.name, x: s.x, y: s.y });
  if (g.power > 0) list.push({ kind: "breaker", id: "breaker", name: "Flip the breaker", ...BREAKER });
  if (g.van && g.van.x > 1440 && !g.van.served) list.push({ kind: "van", id: "van", name: "Ice cream!", x: g.van.x, y: 1405 });
  return list;
}

export function nearest(g: Game): Station | null {
  let best: Station | null = null, dist = 74;
  for (const s of stations(g)) {
    const d = Math.hypot(s.x - g.player.x, s.y - g.player.y);
    if (d < dist) [best, dist] = [s, d];
  }
  return best;
}

export const nearPet = (g: Game, p: Pet) => Math.hypot(p.x - g.player.x, p.y - g.player.y) < 72;

/** What the action button would do right now. Shown as the prompt and on the touch button. */
export function actionLabel(g: Game): string {
  if (g.grab) return "Shake it off!";
  if (atBins(g)) return "Throw it out";
  if (g.task) return "";
  if (nearDesk(g) && !finished(g)) return g.catOnDesk ? "Move the cat, politely" : g.power > 0 ? "" : "Hold: one small step";
  const s = nearest(g);
  if (s) return s.name;
  if (nearPet(g, g.dog)) return "Pet Biscuit";
  if (nearPet(g, g.cat)) return "Pet Pixel";
  if (onGrass(g.player.x, g.player.y) && g.grassCooldown <= 0) return "Hold: touch grass";
  return "";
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
