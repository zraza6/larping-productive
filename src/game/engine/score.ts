/** Turning an honest evening into a number. */
import { EVENING_MINUTES, finished, needsLeft, type Game } from "./state";

export function score(g: Game, legit: boolean): number {
  const all = finished(g) && needsLeft(g).length === 0;
  const left = all && g.mode !== "chill" ? Math.max(0, EVENING_MINUTES - g.time) : 0;
  const chores = g.needs.filter((id) => g.choresDone.includes(id) && !g.missed.includes(id)).length;
  const base = g.done * 100 + chores * 200 + left * 4 + g.won.length * 150 + g.stats.bonus - g.stats.hits * 15 - g.larps.length * 60 - g.stats.away * 40;
  return Math.max(0, Math.round(base * (legit ? 1.2 : 1)));
}
