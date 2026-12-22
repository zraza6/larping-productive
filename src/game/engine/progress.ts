/** Chores, challenges, and when the evening ends. */

import { CHALLENGES, chore, type ChallengeId, type ChoreId } from "../content";
import { strike } from "./boss";
import { addFeels, burst, float, pose, say, sound, stamp } from "./effects";
import { EVENING_MINUTES, beaten, type Game } from "./state";

export function checkChallenges(g: Game, end = false) {
  const s = g.stats, won = beaten(g);
  const test: Record<ChallengeId, boolean> = {
    grass: s.grass > 0, shake: s.resets >= 3, pets: g.petted.dog && g.petted.cat, notes: g.notes.filter(Boolean).length >= 3,
    perfect: s.perfect > 0, mirror: s.mirror > 0, combo: s.combo >= 2, wall: s.sent >= 8,
    early: end && won && g.time <= 210, nolarp: end && won && g.larps.length === 0, urgent: end && won && s.urgentHits === 0,
  };
  for (const id of g.challenges) {
    if (!test[id] || g.won.includes(id)) continue;
    g.won.push(id);
    sound(g, "good");
    float(g, `Sticker: ${CHALLENGES[id].name}`, true, g.player.x, g.player.y - 165);
    burst(g, g.player.x, g.player.y - 60, 8, ["#fff"], 230, CHALLENGES[id].icon);
  }
}

export function settle(g: Game) {
  if (g.phase === "send" || g.phase === "over") return;
  if (g.mode !== "chill" && g.time >= EVENING_MINUTES) {
    g.phase = "over";
    g.grab = null;
    g.mini = null;
    g.duel = null;
    g.trance = null;
    checkChallenges(g, true);
  } else if (g.feels >= 100 && g.phase === "play" && !g.trance) {
    g.phase = "call";
    g.grab = null;
    g.duel = null;
  }
}

/** A real chore is done: two hits. */
export function finishChore(g: Game, id: ChoreId, quality: number) {
  g.mini = null;
  if (g.phase === "mini") g.phase = "play";
  if (g.choresDone.includes(id)) return;
  g.choresDone.push(id);
  if (quality >= 1) g.stats.perfect++;
  g.stats.bonus += Math.round(quality * 60);
  addFeels(g, -20);
  const c = chore(id);
  stamp(g, true, c.name);
  say(g, c.done);
  burst(g, g.player.x, g.player.y - 60, 18, ["#7C9A4E", "#E8C547", "#FAF4E6"], 260);
  pose(g, "cheer", 0.9);
  g.blocked = 0;
  strike(g, 2);
  g.player.pose = "cheer";
  g.player.poseFor = 1;
  checkChallenges(g);
  settle(g);
}
