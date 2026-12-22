/** What the player can decide to do. */

import { HELPERS, PINGS, chore, type ChoreId, type HelperId } from "../content";
import { strike } from "./boss";
import { startDuel } from "./duel";
import { addFeels, bossPose, burst, float, pose, puff, say, show, sound, stamp } from "./effects";
import { dazeLures } from "./lures";
import { atBins, nearDesk, nearPet, nearest } from "./movement";
import { checkChallenges, finishChore, settle } from "./progress";
import { BOSS_HP, bossPhase, pet, type Game, type WorldTask } from "./state";

export const PULSE_RADIUS = 220;
export const PULSE_COOLDOWN = 4.5;

/** Mash to break free. If you make it, the message cost you nothing. */
export function shake(g: Game) {
  if (g.phase !== "play" || !g.grab) return;
  g.grab.presses++;
  g.shake = Math.max(g.shake, 0.12);
  sound(g, "click");
  if (g.grab.presses < PINGS[g.grab.tier].mash) return;
  const bonus = 5 + g.grab.tier * 5;
  g.grab = null;
  g.stats.resets++;
  g.stats.bonus += bonus;
  addFeels(g, -10);
  float(g, "Shook it off", true);
  show(g, "blast", g.player.x, g.player.y, 60, 200, 0.45);
  burst(g, g.player.x, g.player.y - 60, 16, ["#7C9A4E", "#FAF4E6"], 280);
  sound(g, "notnow");
  checkChallenges(g);
}

/** Your flashlight, once you have fetched it. */
export function toggleTorch(g: Game) {
  if (!g.torch) return say(g, "The flashlight is in the kitchen dresser.", 3);
  g.torchOn = !g.torchOn;
  sound(g, "click");
}

/** One press of the action button. */
export function act(g: Game) {
  if (g.phase !== "play" || g.trance) return;
  if (g.grab) return shake(g);
  if (g.duel) return;
  if (atBins(g)) {
    g.task = null;
    return finishChore(g, "trash", 1);
  }
  if (g.task) return;
  if (nearDesk(g) && bossPhase(g) < 3) {
    if (!g.catOnDesk && g.blocked > 0) return float(g, "He won't move!", false);
    if (!g.catOnDesk) return startDuel(g);
    g.catOnDesk = false;
    g.cat = { ...pet(1700, 575), happy: 1.5, tx: 1460, ty: 700 };
    g.petted.cat = true;
    sound(g, "meow");
    burst(g, 1880, 330, 6, ["#fff"], 150, "heart");
    return;
  }
  const s = nearest(g);
  if (s?.kind === "breaker") {
    g.power = 0;
    g.stats.bonus += 80;
    sound(g, "click");
    return float(g, "Lights on! +80", true);
  }
  if (s?.kind === "van" && g.van) {
    g.van.served = true;
    g.van.stay = Math.min(g.van.stay, 2);
    g.feels = 0;
    g.player.boost = 22;
    g.stats.bonus += 60;
    pose(g, "cheer", 1);
    sound(g, "good");
    burst(g, g.player.x, g.player.y - 60, 14, ["#FAF4E6", "#D9682E", "#E8C547"], 220);
    return say(g, "Not everything has to be useful.");
  }
  if (s?.kind === "torch") {
    g.torch = g.torchOn = true;
    g.stats.bonus += 20;
    sound(g, "drawer");
    return say(g, "A flashlight. F turns it on and off.", 5);
  }
  if (s?.kind === "mirror") {
    g.phase = "mirror";
    g.stats.mirror++;
    return;
  }
  if (s?.kind === "helper") return takeHelp(g, s.id as HelperId);
  if (s?.kind === "chore") return startChore(g, s.id as ChoreId);
  for (const [name, p] of [["dog", g.dog], ["cat", g.cat]] as const) {
    if (!nearPet(g, p)) continue;
    if (p.happy <= 0) {
      sound(g, name === "dog" ? "bark" : "meow");
      sound(g, name === "dog" ? "dog-happy" : "cat-purr");
      burst(g, p.x, p.y - 40, 6, ["#fff"], 140, "heart");
      addFeels(g, -8);
    }
    p.happy = 2.5;
    g.petted[name] = true;
    return checkChallenges(g);
  }
}

function startChore(g: Game, id: ChoreId) {
  if (chore(id).play !== "world") {
    g.mini = id;
    g.phase = "mini";
    return;
  }
  if (id === "trash" || id === "mow") g.task = { id };
  if (id === "dog") g.task = { id, stop: 0 };
  if (id === "vacuum") {
    const spots = [[980, 880], [1190, 880], [1250, 945], [1345, 890], [1465, 700], [1465, 585], [1180, 575]];
    g.task = { id, bunnies: spots.map(([x, y]) => ({ x, y })) };
  }
  sound(g, id === "dog" ? "bark" : "click");
  say(g, { trash: "To the bins!", mow: "Mow!", dog: "Follow the paw marks!", vacuum: "Catch the dust bunnies!" }[id as WorldTask["id"]]);
}

function takeHelp(g: Game, id: HelperId) {
  const h = HELPERS.find((x) => x.id === id)!;
  g.helpers.push(id);
  if (g.mode !== "chill") g.time += 3;
  say(g, h.done);
  sound(g, id === "coffee" ? "coffee" : id === "phone" ? "drawer" : "good");
  pose(g, "cheer", 0.7);
  if (id === "coffee") g.player.boost = 32;
  if (id === "phone") {
    g.quiet = 28;
    for (const p of g.pings) burst(g, p.x, p.y, 6, ["#FAF4E6"], 160);
    g.pings = [];
  }
  if (id === "friend") {
    stamp(g, true, h.name);
    strike(g, 1);
  } else float(g, h.name, true);
  if (id === "stars") {
    g.feels = 0;
    g.stats.bonus += 60;
    burst(g, g.player.x, g.player.y - 90, 12, ["#fff"], 200, "fx-star");
  }
}

/** Pushes everything away: messages, paper balls and charming furniture. */
export function notNow(g: Game) {
  if (g.phase !== "play" || g.pulseCooldown > 0 || g.trance) return;
  g.pulse = 0.45;
  g.pulseCooldown = PULSE_COOLDOWN;
  sound(g, "notnow");
  show(g, "shock", g.player.x, g.player.y, 3, PULSE_RADIUS * 2.5, 0.55, "#FAF4E6", true);
  const before = g.pings.length, p = g.player;
  g.pings = g.pings.filter((q) => {
    const hit = q.warn <= 0 && Math.hypot(q.x - p.x, q.y - p.y + 50) < PULSE_RADIUS + PINGS[q.tier].size / 2;
    if (hit) burst(g, q.x, q.y, 10, [PINGS[q.tier].color, "#FAF4E6"], 240);
    return !hit;
  });
  g.balls = g.balls.filter((b) => b.age < 0 || Math.hypot(b.tx - p.x, b.ty - p.y) > PULSE_RADIUS);
  const dazed = dazeLures(g, PULSE_RADIUS), sent = before - g.pings.length;
  g.stats.sent += sent;
  float(g, sent + dazed > 1 ? `Not now ×${sent + dazed}` : "Not now", true);
  checkChallenges(g);
}

/** The player really left the tab. In a game about distractions, that counts. */
export function cameBack(g: Game, seconds: number) {
  if (g.phase === "over" || g.phase === "send" || seconds < 2) return;
  g.stats.away++;
  addFeels(g, Math.min(25, 8 + seconds / 2));
  g.shake = 0.4;
  bossPose(g, "laugh", 2.5);
  sound(g, "boss-laugh");
  const s = Math.round(seconds);
  say(g, [
    `You left the tab for ${s} seconds. A REAL one got you.`,
    `Gone again. ${s} seconds. I'm a video game and I'm worried.`,
    `${s} seconds. Was it important? No? Interesting.`,
  ][Math.min(2, g.stats.away - 1)], 7);
}

export function leaveMirror(g: Game) {
  if (g.phase !== "mirror") return;
  g.phase = "play";
  if (g.mirrorCooldown <= 0 && g.feels > 0) {
    addFeels(g, -45);
    g.mirrorCooldown = 45;
    float(g, "Costume off", true);
    puff(g, g.player.x, g.player.y - 50, 6);
  }
  checkChallenges(g);
}

export function answerMom(g: Game, talk: boolean) {
  if (g.phase !== "mom") return;
  g.phase = "play";
  if (g.mode !== "chill") g.time += talk ? 18 : 2;
  g.stats.bonus += talk ? 120 : 30;
  if (talk) {
    addFeels(g, -30);
    burst(g, g.player.x, g.player.y - 60, 10, ["#fff"], 170, "heart");
  }
  float(g, talk ? "Worth it. +120" : "+30", true);
  settle(g);
}

/** Tomorrow You heard your answer. */
export function resolveCall(g: Game, legit: boolean) {
  if (g.phase !== "call") return;
  g.phase = "play";
  g.pings = [];
  g.balls = [];
  g.spawnIn = 4;
  if (legit) {
    g.feels = 0;
    g.stats.bonus += 100;
    const back = Math.round(Math.min(20, g.time));
    g.time = Math.max(0, g.time - 20);
    stamp(g, true, "Honest");
    float(g, back ? `+${back} min` : "Costume off", true);
  } else {
    g.feels = 50;
    g.boss.hp = Math.min(BOSS_HP + 4, g.boss.hp + 2);
    bossPose(g, "laugh", 2);
    sound(g, "boss-laugh");
    stamp(g, false, "Nice speech");
  }
}
