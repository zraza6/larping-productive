/** Turning an honest evening into a number. Vibes are not in here, on purpose. */

import { EVENING_MINUTES, beaten, type Game } from "./state";

export function score(g: Game): number {
  const won = beaten(g), left = won && g.mode !== "chill" ? Math.max(0, EVENING_MINUTES - g.wonAt) : 0;
  const real = g.damage * 100 + (won ? 800 : 0) + left * 3 + g.won.length * 150 + g.stats.bonus;
  const larp = g.larps.length * 60 + g.stats.hits * 15 + g.stats.bonked * 10 + g.stats.away * 40;
  return Math.max(0, Math.round(real - larp));
}

export const leftover = (g: Game) => Math.max(0, g.boss.hp);
