/** Chores, challenges, and when the evening ends. */

import { CHALLENGES, chore, type ChallengeId, type ChoreId } from "../content";
import { strike } from "./boss";
import { addFeels, burst, float, pose, say, show, sound, stamp } from "./effects";
import { EVENING_MINUTES, beaten, bossPhase, type Game } from "./state";

/** Long enough to see him sit down on the keyboard before the phone rings. */
export const RING = 1.6;
/** If you never sat down to work by then, Tomorrow You calls anyway. */
const LATEST_CALL = 90;

export function checkChallenges(g: Game, end = false) {
  const s = g.stats, won = beaten(g);
  const test: Record<ChallengeId, boolean> = {
    grass: s.grass > 0, shake: s.resets >= 3, pets: g.petted.dog && g.petted.cat, notes: g.notes.filter(Boolean).length >= 3,
    perfect: s.perfect > 0, mirror: s.mirror > 0, combo: s.combo >= 2, wall: s.sent >= 8,
    early: end && won && g.time <= 330, nolarp: end && won && g.larps.length === 0, urgent: end && won && s.urgentHits === 0,
  };
  for (const id of g.challenges) {
    if (!test[id] || g.won.includes(id)) continue;
    g.won.push(id);
    sound(g, "good");
    float(g, `Sticker: ${CHALLENGES[id].name}`, true, g.player.x, g.player.y - 165);
    burst(g, g.player.x, g.player.y - 60, 8, ["#fff"], 230, CHALLENGES[id].icon);
  }
}

function pickUp(g: Game) {
  g.phase = "call";
  g.called = true;
  g.ring = 0;
  g.grab = null;
  g.duel = null;
}

/** One call every evening, for everyone: the first time he throws you out, or a little later if you never went near the desk. */
export function runPhone(g: Game, dt: number) {
  if (g.trance) return;
  if (g.ring > 0) {
    g.ring -= dt;
    if (g.ring <= 0) pickUp(g);
  } else if (!g.called && (g.mode === "chill" ? g.elapsed : g.time) > LATEST_CALL && !g.duel && !g.task && !g.grab && bossPhase(g) < 3) g.ring = 0.4;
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
  } else if (g.feels >= 100 && g.phase === "play" && !g.trance) pickUp(g);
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
  show(g, "shock", g.player.x, g.player.y, 3, 460, 0.7, "#8FCB4F", true);
  strike(g, 2);
  g.player.pose = "cheer";
  g.player.poseFor = 1;
  checkChallenges(g);
  settle(g);
}
