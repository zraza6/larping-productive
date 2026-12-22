/** What the player can decide to do. */
import { PINGS, SPOTS, chore, type ChoreId } from "../content";
import { addFeels, burst, float, say, sound } from "./effects";
import { atBins, nearDesk, nearPet, nearest } from "./movement";
import { checkChallenges, finishChore, settle, visitSpot } from "./progress";
import { finished, pet, type Game, type WorldTask } from "./state";

export const PULSE_RADIUS = 210;
export const PULSE_COOLDOWN = 5;

/** Mash to break free. If you make it, the message gave you no larp at all. */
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
  addFeels(g, -6);
  float(g, `Larp reset  +${bonus}`, true);
  burst(g, g.player.x, g.player.y - 60, 14, ["#7C9A4E", "#FAF4E6"], 260);
  sound(g, "notnow");
}

/** One press of the action button. */
export function act(g: Game) {
  if (g.phase !== "play") return;
  if (g.grab) return shake(g);
  if (atBins(g)) {
    g.task = null;
    return finishChore(g, "trash", 1);
  }
  if (g.task) return;
  if (nearDesk(g) && !finished(g)) {
    if (g.catOnDesk) {
      g.catOnDesk = false;
      g.cat = { ...pet(1700, 575), happy: 1.5, tx: 1460, ty: 700 };
      g.petted.cat = true;
      sound(g, "meow");
      burst(g, 1880, 330, 6, ["#fff"], 150, "heart");
      say(g, "Pixel leaves, offended. The keyboard is warm.");
    }
    return;
  }
  const s = nearest(g);
  if (s?.kind === "breaker") {
    g.power = 0;
    g.stats.bonus += 80;
    sound(g, "click");
    say(g, "Light! The house hums again.");
    return float(g, "+80", true);
  }
  if (s?.kind === "van" && g.van) {
    g.van.served = true;
    g.van.stay = Math.min(g.van.stay, 2);
    g.feels = 0;
    g.player.boost = 22;
    g.stats.bonus += 60;
    sound(g, "good");
    burst(g, g.player.x, g.player.y - 60, 14, ["#FAF4E6", "#D9682E", "#E8C547"], 220);
    return say(g, "Two scoops, two minutes outside. Not everything has to be useful.");
  }
  if (s && (s.kind === "chore" || s.kind === "spot")) {
    g.ask = { kind: s.kind, id: s.id };
    g.phase = "ask";
    const voice = s.kind === "chore" ? chore(s.id as ChoreId).voice : SPOTS.find((p) => p.id === s.id)?.voice;
    if (voice) sound(g, voice);
    return;
  }
  for (const [name, p] of [["dog", g.dog], ["cat", g.cat]] as const) {
    if (!nearPet(g, p)) continue;
    if (p.happy <= 0) {
      sound(g, name === "dog" ? "bark" : "meow");
      burst(g, p.x, p.y - 40, 6, ["#fff"], 140, "heart");
    }
    p.happy = 2.5;
    g.petted[name] = true;
    return;
  }
}

export function notNow(g: Game) {
  if (g.phase !== "play" || g.pulseCooldown > 0) return;
  g.pulse = 0.45;
  g.pulseCooldown = PULSE_COOLDOWN;
  sound(g, "notnow");
  const before = g.pings.length;
  g.pings = g.pings.filter((p) => {
    const hit = p.warn <= 0 && Math.hypot(p.x - g.player.x, p.y - g.player.y + 50) < PULSE_RADIUS + PINGS[p.tier].size / 2;
    if (hit) burst(g, p.x, p.y, 10, [PINGS[p.tier].color, "#FAF4E6"], 240);
    return !hit;
  });
  const sent = before - g.pings.length;
  g.stats.sent += sent;
  float(g, sent > 1 ? `Not now ×${sent}` : "Not now", true);
}

/** The player really left the tab. In a game about distractions, that counts. */
export function cameBack(g: Game, seconds: number) {
  if (g.phase === "over" || seconds < 2) return;
  g.stats.away++;
  addFeels(g, Math.min(25, 8 + seconds / 2));
  g.shake = 0.4;
  sound(g, "alarm");
  float(g, "REAL distraction detected", false);
  const s = Math.round(seconds);
  say(g, [
    `You left the tab for ${s} seconds. A real one got you. That is worth more larp than anything in this house.`,
    `Gone again, ${s} seconds. I am a video game and I am worried about your focus.`,
    `${s} seconds away. Was it important? No? Interesting.`,
  ][Math.min(2, g.stats.away - 1)], 9);
}

export function answerAsk(g: Game, accept: boolean) {
  const ask = g.ask;
  if (g.phase !== "ask" || !ask) return;
  g.ask = null;
  g.phase = "play";
  if (!accept) {
    const trap = ask.kind === "spot" ? !SPOTS.find((s) => s.id === ask.id)?.legit : !g.needs.includes(ask.id as ChoreId);
    if (trap) addFeels(g, -4);
    return;
  }
  if (ask.kind === "spot") return visitSpot(g, SPOTS.find((s) => s.id === ask.id)!);
  const id = ask.id as ChoreId;
  if (chore(id).play !== "world") {
    g.mini = id;
    g.phase = "mini";
    return;
  }
  if (id === "trash" || id === "mow") g.task = { id };
  if (id === "dog") g.task = { id, stop: 0 };
  if (id === "vacuum") {
    const spots = [[980, 880], [1190, 880], [1250, 945], [1010, 980], [1345, 890], [1465, 700], [1465, 585], [1180, 575], [1140, 500], [1000, 555]];
    g.task = { id, bunnies: spots.map(([x, y]) => ({ x, y })) };
  }
  say(g, {
    trash: "Carry it to the bins by the driveway.", mow: "Cut the tall grass. Mind your stripes.",
    dog: "Walk Biscuit to the three paw marks on the sidewalk.", vacuum: "Catch every dust bunny.",
  }[id as WorldTask["id"]]);
}

export function lookInMirror(g: Game) {
  g.ask = null;
  g.mini = null;
  g.phase = "mirror";
  g.stats.mirror++;
}

export function leaveMirror(g: Game) {
  if (g.phase !== "mirror") return;
  g.phase = "play";
  checkChallenges(g);
}

export function answerMom(g: Game, talk: boolean) {
  if (g.phase !== "mom") return;
  g.phase = "play";
  if (g.mode !== "chill") g.time += talk ? 20 : 2;
  if (talk) {
    g.stats.bonus += 120;
    addFeels(g, -10);
    burst(g, g.player.x, g.player.y - 60, 8, ["#fff"], 170, "heart");
    say(g, "Twenty minutes about her tomatoes. Worth it. +120");
  } else {
    g.stats.bonus += 30;
    say(g, "'Call you tomorrow, love you.' And you meant it. +30");
  }
  settle(g);
}

export function resolveCall(g: Game, legit: boolean) {
  if (g.phase !== "call") return;
  if (legit) {
    g.feels = 15;
    g.time = Math.max(0, g.time - 20);
    say(g, "Tomorrow You believes you. You get 20 minutes back.");
  } else {
    g.feels = 55;
    g.steps++;
    say(g, "Tomorrow You hangs up. The project grew.");
  }
  g.pings = [];
  g.spawnIn = 4;
  g.phase = "play";
}
