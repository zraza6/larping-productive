import { HELPERS, PINGS, chore, type ChallengeId, type ChoreId } from "@/game/content";
import { MOW_SHARE, actionLabel, agenda, bossPhase, clockLabel, goalText, hint, reflection, stepName, type Game, type Phase, type Step } from "@/game/engine";
import type { Facts } from "@/game/house-rules";

/** The small part of the game that React needs, eleven times a second. */
export type Hud = {
  phase: Phase; clock: string; time: number; hp: number; bossPhase: 1 | 2 | 3; bossHurt: boolean; bossFed: boolean; feels: number; vibes: number;
  legit: { id: ChoreId; icon: string; state: "" | "done" | "missed" }[]; message: string; room: string; label: string; pulse: number;
  grabbed: number; presses: number; dueling: boolean; mini: ChoreId | null; task: string; won: ChallengeId[]; face: ReturnType<typeof reflection>; hint: ReturnType<typeof hint>; holdLeft: number;
  now: string; steps: Step[]; torch: "" | "on" | "off"; dark: boolean;
};

export function hudOf(g: Game): Hud {
  return {
    phase: g.phase, clock: clockLabel(g.time), time: g.time, hp: g.boss.hp, bossPhase: bossPhase(g),
    bossHurt: g.boss.poseFor > 0 && g.boss.pose === "hurt", bossFed: g.boss.poseFor > 0 && g.boss.pose === "eat", feels: Math.round(g.feels), vibes: g.vibes,
    legit: g.legit.map((id) => ({ id, icon: chore(id).icon, state: g.missed.includes(id) ? "missed" : g.choresDone.includes(id) ? "done" : "" })),
    message: g.messageFor > 0 ? g.message : "", room: g.roomFor > 0 && !g.stamp && !g.trance && g.phase === "play" && g.elapsed > 3 ? g.room : "", label: actionLabel(g), pulse: g.pulseCooldown,
    grabbed: g.grab ? g.grab.tier + 1 : 0, presses: g.grab?.presses ?? 0, dueling: !!g.duel, mini: g.mini, task: taskText(g), won: [...g.won], face: reflection(g), hint: hint(g), holdLeft: g.grab ? Math.max(0, g.grab.left / PINGS[g.grab.tier].hold) : 0,
    now: goalText(g), steps: agenda(g), torch: g.torch ? (g.torchOn ? "on" : "off") : "", dark: g.power > 0,
  };
}

function taskText(g: Game): string {
  const t = g.task;
  if (t?.id === "mow") return `${Math.min(100, Math.round((g.mowedCount / g.mowed.length / MOW_SHARE) * 100))}%`;
  if (t?.id === "vacuum") return `${t.bunnies.length} left`;
  if (t?.id === "dog") return `${t.stop}/2`;
  return "";
}

export function factsOf(g: Game): Facts {
  const helped = HELPERS.filter((h) => g.helpers.includes(h.id) && h.id === "friend").map((h) => h.name);
  // Paper that is still in the air already counts as work done.
  const flying = g.flyers.reduce((a, f) => a + Math.max(0, f.damage), 0);
  return {
    task: g.plan.task, won: g.boss.hp <= 0, damage: g.damage + flying, steps: g.plan.steps.slice(0, g.steps), chores: [...g.choresDone.map((id) => chore(id).name), ...helped],
    larps: g.larps, hits: g.stats.hits, away: g.stats.away, thrown: g.stats.thrown, next: stepName(g),
  };
}
