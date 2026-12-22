/** Steps, chores, larps, challenges and when the evening ends. */
import { CHALLENGES, chore, type ChallengeId, type ChoreId, type Spot } from "../content";
import { DESK } from "../world";
import { addFeels, burst, float, say, sound } from "./effects";
import { EVENING_MINUTES, finished, needsLeft, stepName, type Game } from "./state";

export function finishStep(g: Game) {
  const name = stepName(g);
  g.done++;
  g.work = 0;
  g.ignored = 0;
  float(g, `Done: ${name}`, true, DESK.x, DESK.y - 250);
  burst(g, DESK.x, DESK.y - 90, 16, ["#FAF4E6", "#F2E6C9", "#E8C547"], 260);
  sound(g, "good");
  if (finished(g)) {
    g.projectAt = g.time;
    g.shake = 0.5;
    sound(g, "fanfare");
    burst(g, DESK.x, DESK.y - 90, 12, ["#fff"], 340, "trophy");
    if (needsLeft(g).length) say(g, "The project is done! Now, what is still on tonight's note?", 7);
  }
}

export function checkChallenges(g: Game, end = false) {
  const s = g.stats;
  const test: Record<ChallengeId, boolean> = {
    grass: s.grass > 0, shake: s.resets >= 3, pets: g.petted.dog && g.petted.cat, notes: g.notes.filter(Boolean).length >= 3,
    perfect: s.perfect > 0, mirror: s.mirror > 0, flow: s.bestFlow >= 1, wall: s.sent >= 8,
    early: g.projectAt >= 0 && g.projectAt <= 210,
    nolarp: end && finished(g) && g.larps.length === 0, urgent: end && s.urgentHits === 0 && finished(g),
  };
  for (const id of g.challenges) {
    if (!test[id] || g.won.includes(id)) continue;
    g.won.push(id);
    sound(g, "good");
    float(g, `Challenge: ${CHALLENGES[id].name}`, true, g.player.x, g.player.y - 160);
    burst(g, g.player.x, g.player.y - 60, 8, ["#fff"], 230, CHALLENGES[id].icon);
  }
}

export function settle(g: Game) {
  if ((finished(g) && needsLeft(g).length === 0) || (g.mode !== "chill" && g.time >= EVENING_MINUTES)) {
    g.phase = "over";
    g.working = false;
    g.grab = null;
    g.mini = null;
    g.ask = null;
    checkChallenges(g, true);
  } else if (g.feels >= 100 && g.phase === "play") {
    g.phase = "call";
    g.working = false;
    g.grab = null;
  }
}

export function visitSpot(g: Game, s: Spot) {
  g.spotsDone.push(s.id);
  g.time += g.mode === "chill" ? 0 : s.minutes;
  say(g, s.result, 6);
  if (!s.legit) {
    g.larps.push(s.name);
    addFeels(g, 27);
    float(g, "LARP  +27 feels productive", false);
    burst(g, g.player.x, g.player.y - 60, 12, ["#B3382C", "#E8C547", "#D9682E"], 210);
    sound(g, "bad");
  } else {
    g.legit++;
    sound(g, "good");
    float(g, "Legit", true);
    if (s.id === "coffee") g.player.boost = 30;
    if (s.id === "phone") {
      g.quiet = 22;
      g.pings = [];
    }
    if (s.id === "tell" && !finished(g)) finishStep(g);
  }
  checkChallenges(g);
  settle(g);
}

export function finishChore(g: Game, id: ChoreId, quality: number) {
  g.mini = null;
  if (g.phase === "mini") g.phase = "play";
  const c = chore(id);
  const first = !g.choresDone.includes(id);
  if (first) g.choresDone.push(id);
  if (quality >= 1) g.stats.perfect++;
  if (g.missed.includes(id)) {
    say(g, "Too late for tonight, but still nicer than before.");
  } else if (g.needs.includes(id) && first) {
    g.legit++;
    addFeels(g, -18);
    g.stats.bonus += Math.round(quality * 100);
    say(g, `Legit. ${c.legit}`, 6);
    float(g, `LEGIT  ${c.name}`, true);
    burst(g, g.player.x, g.player.y - 60, 18, ["#7C9A4E", "#E8C547", "#FAF4E6"], 260);
    sound(g, "good");
  } else if (first) {
    g.larps.push(c.name);
    addFeels(g, 30);
    say(g, `Larp. ${c.larp}`, 6);
    float(g, "LARP  +30 feels productive", false);
    burst(g, g.player.x, g.player.y - 60, 14, ["#B3382C", "#E8C547", "#D9682E"], 220);
    sound(g, "bad");
  }
  checkChallenges(g);
  settle(g);
}
