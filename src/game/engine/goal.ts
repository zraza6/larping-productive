/** Tonight on paper: what to do now and where everything is. The map reads this. */

import { HELPERS, LURES, chore } from "../content";
import { BINS, BREAKER, DESK, roomAt, upstairs } from "../world";
import { objective } from "./movement";
import { bossPhase, type Game } from "./state";

export type Mark = { x: number; y: number; icon: string; name: string; kind: "you" | "boss" | "goal" | "chore" | "help" | "larp"; done?: boolean; missed?: boolean };

const same = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 4;

/** One plain sentence: the next thing that is worth doing. */
export function goalText(g: Game): string {
  const t = g.task, to = objective(g);
  if (t?.id === "trash") return "Carry the trash to the green bins.";
  if (t?.id === "mow") return "Mow the long grass in the garden.";
  if (t?.id === "vacuum") return "Catch the dust bunnies.";
  if (t?.id === "dog") return "Walk Biscuit along the sidewalk.";
  if (bossPhase(g) === 3) return "He is small and scared. Catch him!";
  if (!to) return "Look around.";
  if (same(to, BREAKER)) return "The lights are out. Find the breaker in the garage.";
  if (same(to, DESK)) return g.catOnDesk ? "Move the cat off your keyboard. Then work." : "Sit down at your desk and work. That hurts him.";
  const c = g.legit.map(chore).find((x) => same(x, to));
  if (c) return `He blocks your desk. Do something real: ${c.name}, ${where(c)}.`;
  return "Tell a friend about it. Said out loud, it gets real.";
}

export function where(p: { x: number; y: number }): string {
  const room = roomAt(p.x, p.y).toLowerCase();
  return `${room || "outside"}${upstairs(p) && room !== "upstairs" ? ", upstairs" : ""}`;
}

/** What to press right now, when something wants you. */
export function hint(g: Game): { key: "Space" | "Move"; text: string } | null {
  const p = g.player, near = (x: number, y: number, r: number) => Math.hypot(x - p.x, y - p.y) < r;
  if (g.phase !== "play" || g.grab || g.duel || g.trance) return null;
  if (g.balls.some((b) => b.age > -0.2 && near(b.tx, b.ty, 70))) return { key: "Move", text: "Step out of the red circle" };
  if (g.lures.some((l) => l.pulling)) return g.pulseCooldown > 0 ? { key: "Move", text: "Walk away, it is weaker than you" } : { key: "Space", text: "Push it away" };
  if (g.pulseCooldown <= 0 && g.pings.some((q) => q.warn <= 0 && near(q.x, q.y + 50, 230))) return { key: "Space", text: "Send the message away" };
  return null;
}

/** Everything worth a pin, the least important first. */
export function marks(g: Game): Mark[] {
  const list: Mark[] = [], to = objective(g);
  for (const l of g.lures) {
    const at = LURES.find((x) => x.id === l.id)!;
    list.push({ x: at.bx, y: at.by - at.size * 0.35, icon: `${l.id}0`, name: at.says, kind: "larp" });
  }
  for (const h of HELPERS) list.push({ x: h.x, y: h.y, icon: h.icon, name: h.name, kind: "help", done: g.helpers.includes(h.id) });
  for (const id of g.legit) {
    const c = chore(id);
    list.push({ x: c.x, y: c.y, icon: c.icon, name: c.name, kind: "chore", done: g.choresDone.includes(id), missed: g.missed.includes(id) });
  }
  if (g.power > 0) list.push({ ...BREAKER, icon: "bolt-z", name: "Breaker", kind: "chore" });
  if (g.task?.id === "trash") list.push({ ...BINS, icon: "trash", name: "Bins", kind: "chore" });
  if (g.boss.hp > 0) list.push({ x: g.boss.x, y: g.boss.y, icon: `task-${g.plan.task}`, name: g.plan.name, kind: "boss" });
  if (to) list.push({ x: to.x, y: to.y, icon: to.icon, name: "Go here", kind: "goal" });
  list.push({ x: g.player.x, y: g.player.y, icon: "", name: "You", kind: "you" });
  return list;
}

