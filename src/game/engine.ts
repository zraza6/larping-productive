import {
  CHALLENGES, CHORES, EVENTS, NOTES, PINGS, PING_TEXT, SPOTS, STEP_COUNT, chore,
  type ChallengeId, type ChoreId, type EventId, type HeroId, type Plan, type Spot,
} from "./content";
import { BINS, BLOCKS, BREAKER, DESK, H, LAWN, W, onGrass, roomAt } from "./world";

/** The evening runs from 19:00 to midnight. */
export const EVENING_MINUTES = 300;
const MINUTES_PER_SECOND = 1.22;
const STEP_SECONDS = 6.4;
export const PULSE_RADIUS = 210;
export const PULSE_COOLDOWN = 5;
const GROW_AFTER = 62;
const GRASS_COOLDOWN = 40;
const TRUCK_AT = 180;
export const MAX_DEBT = 5;
const CELL = 23;
export const LAWN_COLS = Math.floor(LAWN.w / CELL);
export const LAWN_ROWS = Math.floor(LAWN.h / CELL);

export type Mode = "daily" | "endless" | "chill";
export type Phase = "play" | "ask" | "mini" | "call" | "mirror" | "mom" | "over";
export type Station = { kind: "chore" | "spot" | "breaker" | "van"; id: string; name: string; x: number; y: number };
export type Ping = { x: number; y: number; vx: number; vy: number; tier: number; text: string; age: number; warn: number };
export type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string; sprite?: string; gravity: number };
export type Floater = { x: number; y: number; text: string; good: boolean; age: number };
type Pet = { x: number; y: number; tx: number; ty: number; wait: number; facing: number; moving: boolean; happy: number };
export type Input = { dx: number; dy: number; act: boolean };
export type WorldTask =
  | { id: "trash" } | { id: "mow" } | { id: "vacuum"; bunnies: { x: number; y: number }[] } | { id: "dog"; stop: number };

export type Game = {
  mode: Mode; night: number; hero: HeroId; plan: Plan; rand: () => number;
  phase: Phase; time: number; elapsed: number;
  player: { x: number; y: number; dir: "down" | "up" | "side"; facing: number; walking: boolean; step: number; boost: number };
  dog: Pet; cat: Pet;
  needs: ChoreId[]; choresDone: ChoreId[]; missed: ChoreId[]; spotsDone: string[];
  steps: number; done: number; work: number; flow: number; working: boolean; ignored: number; grown: number; projectAt: number;
  feels: number; larps: string[]; legit: number;
  pings: Ping[]; spawnIn: number; quiet: number;
  grab: { tier: number; presses: number; left: number; text: string } | null;
  pulse: number; pulseCooldown: number;
  grass: number; grassCooldown: number;
  task: WorldTask | null; mowed: Uint8Array; mowedCount: number; mowTrail: { x: number; y: number }[];
  ask: { kind: "chore" | "spot"; id: string } | null; mini: ChoreId | null;
  events: { id: EventId; at: number }[]; power: number; wifi: number; catOnDesk: boolean;
  van: { x: number; stay: number; served: boolean } | null;
  truck: { x: number; stay: number } | null; truckDone: boolean;
  cars: { x: number; speed: number; sprite: string }[]; carIn: number;
  notes: boolean[]; petted: { dog: boolean; cat: boolean };
  challenges: ChallengeId[]; won: ChallengeId[];
  stats: {
    hits: number; urgentHits: number; resets: number; sent: number; grass: number; perfect: number; mirror: number;
    bestFlow: number; bonus: number; away: number;
  };
  particles: Particle[]; floaters: Floater[]; shake: number;
  message: string; messageFor: number; room: string; roomFor: number;
  sounds: string[];
};

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Same seed, same evening: this is what makes the Daily fair. */
export function tonight(seed: number): { needs: ChoreId[]; challenges: ChallengeId[]; events: { id: EventId; at: number }[] } {
  const rand = rng(seed ^ 0x5bd1e995);
  const needs = shuffle(CHORES.map((c) => c.id), rand).slice(0, 3);
  const challenges = shuffle(Object.keys(CHALLENGES) as ChallengeId[], rand).slice(0, 3);
  const events = shuffle(Object.keys(EVENTS) as EventId[], rand).slice(0, 3)
    .map((id, i) => ({ id, at: [48, 112, 212][i] + rand() * 26 }));
  return { needs, challenges, events };
}

const pet = (x: number, y: number): Pet => ({ x, y, tx: x, ty: y, wait: 2, facing: 1, moving: false, happy: 0 });

export function createGame(o: { mode: Mode; night: number; debt: number; seed: number; hero: HeroId; plan: Plan }): Game {
  const night = tonight(o.seed);
  return {
    mode: o.mode, night: o.night, hero: o.hero, plan: o.plan, rand: rng(o.seed),
    phase: "play", time: 0, elapsed: 0,
    player: { x: 1465, y: 890, dir: "up", facing: 1, walking: false, step: 0, boost: 0 },
    dog: pet(690, 510), cat: pet(1240, 890),
    needs: night.needs, choresDone: [], missed: [], spotsDone: [],
    steps: STEP_COUNT + o.debt, done: 0, work: 0, flow: 0, working: false, ignored: 0, grown: 0, projectAt: -1,
    feels: 10, larps: [], legit: 0,
    pings: [], spawnIn: 7, quiet: 0, grab: null, pulse: 0, pulseCooldown: 0, grass: 0, grassCooldown: 0,
    task: null, mowed: new Uint8Array(LAWN_COLS * LAWN_ROWS), mowedCount: 0, mowTrail: [],
    ask: null, mini: null,
    events: night.events, power: 0, wifi: 0, catOnDesk: false, van: null, truck: null, truckDone: false, cars: [], carIn: 3,
    notes: NOTES.map(() => false), petted: { dog: false, cat: false },
    challenges: night.challenges, won: [],
    stats: { hits: 0, urgentHits: 0, resets: 0, sent: 0, grass: 0, perfect: 0, mirror: 0, bestFlow: 0, bonus: 0, away: 0 },
    particles: [], floaters: [], shake: 0,
    message: "", messageFor: 0, room: "", roomFor: 0, sounds: [],
  };
}

export function clockLabel(time: number): string {
  const total = 19 * 60 + Math.min(EVENING_MINUTES, Math.floor(time));
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function stepName(g: Game): string {
  const names = g.plan.steps;
  // However long the project gets, the last step is always the one that ships it.
  return g.done >= g.steps - 1 ? names[names.length - 1] : names[Math.min(g.done, names.length - 2)];
}

export const finished = (g: Game) => g.done >= g.steps;
export const needsLeft = (g: Game) => g.needs.filter((id) => !g.choresDone.includes(id) && !g.missed.includes(id));
export const leftover = (g: Game) => g.steps - g.done + needsLeft(g).length + g.missed.length;

/** What the mirror shows: the truth, not the feeling. */
export function reflection(g: Game): "guru" | "proud" | "tom" {
  const real = (g.done + g.needs.filter((id) => g.choresDone.includes(id)).length) / (g.steps + g.needs.length);
  if (real >= 0.55 && g.feels < 70) return "proud";
  if (g.feels >= 45 || g.larps.length >= 2) return "guru";
  return "tom";
}

export function say(g: Game, message: string, seconds = 5) {
  g.message = message;
  g.messageFor = seconds;
}

function float(g: Game, text: string, good: boolean, x = g.player.x, y = g.player.y - 118) {
  g.floaters.push({ x, y, text, good, age: 0 });
}

const sound = (g: Game, name: string) => g.sounds.push(name);

function burst(g: Game, x: number, y: number, n: number, colors: string[], speed = 190, sprite?: string) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, age: 0, life: 0.6 + Math.random() * 0.6,
      size: sprite ? 26 + Math.random() * 16 : 5 + Math.random() * 7, color: colors[i % colors.length], sprite, gravity: 330,
    });
  }
}

function addFeels(g: Game, amount: number) {
  g.feels = Math.max(0, Math.min(100, g.feels + amount));
}

function finishStep(g: Game) {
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

function checkChallenges(g: Game, end = false) {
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

function settle(g: Game) {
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

function collide(p: { x: number; y: number }, r: number) {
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
const atBins = (g: Game) => g.task?.id === "trash" && Math.hypot(BINS.x - g.player.x, BINS.y - g.player.y) < 90;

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

const nearPet = (g: Game, p: Pet) => Math.hypot(p.x - g.player.x, p.y - g.player.y) < 72;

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

function visitSpot(g: Game, s: Spot) {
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

function spawnPing(g: Game) {
  const late = Math.min(1, g.time / EVENING_MINUTES), n = g.night - 1;
  // The worse things get, the more serious the messages become.
  const urgent = 0.05 + late * 0.11 + n * 0.02 + (g.feels > 70 ? 0.05 : 0);
  const alert = 0.16 + late * 0.12 + n * 0.02;
  const r = g.rand();
  const tier = r < urgent ? 3 : r < urgent + alert ? 2 : r < urgent + alert + 0.34 ? 1 : 0;
  const a = g.rand() * Math.PI * 2, d = 560;
  const own = g.plan.pings;
  const texts = own.length && g.rand() < 0.45 ? own : PING_TEXT[tier];
  g.pings.push({
    x: g.player.x + Math.cos(a) * d, y: g.player.y + Math.sin(a) * d * 0.75, vx: 0, vy: 0, tier,
    text: texts[Math.floor(g.rand() * texts.length)], age: 0, warn: tier === 3 ? 1.4 : 0,
  });
  if (tier >= 2) sound(g, tier === 3 ? "alarm" : "ping");
}

function movePet(p: Pet, dt: number, speed: number, pick: () => [number, number]) {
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

function startEvent(g: Game, id: EventId) {
  if (id === "cat" && finished(g)) return;
  say(g, EVENTS[id], 7);
  if (id === "power") {
    g.power = 34;
    g.shake = 0.3;
    sound(g, "power");
  }
  if (id === "wifi") {
    g.wifi = 16;
    for (const p of g.pings) burst(g, p.x, p.y, 6, ["#FAF4E6"], 160);
    g.pings = [];
    sound(g, "power");
  }
  if (id === "cat") {
    g.catOnDesk = true;
    sound(g, "meow");
  }
  if (id === "van") g.van = { x: -320, stay: 16, served: false };
  if (id === "mom") {
    g.phase = "mom";
    sound(g, "mom");
  }
}

function runEvents(g: Game, dt: number) {
  const due = g.events.findIndex((e) => g.time >= e.at);
  if (due >= 0 && !g.grab && !g.task && !g.working) {
    startEvent(g, g.events.splice(due, 1)[0].id);
    if (g.phase !== "play") return;
  }
  // Chill evenings have no clock, so events come with real time instead.
  if (g.mode === "chill" && g.events.length && g.elapsed > (4 - g.events.length) * 60) g.events[0].at = 0;
  g.power = Math.max(0, g.power - dt);
  g.wifi = Math.max(0, g.wifi - dt);
  g.quiet = Math.max(0, g.quiet - dt);
  if (g.van) {
    if (g.van.x < 1465 || g.van.stay <= 0) g.van.x += dt * (g.van.stay <= 0 ? 330 : Math.min(330, 60 + (1465 - g.van.x)));
    if (g.van.x >= 1455) g.van.stay -= dt;
    if (g.van.x > W + 400) g.van = null;
  }
  if (!g.truckDone && g.time >= TRUCK_AT - 12 && !g.truck) {
    g.truck = { x: -400, stay: 3.4 };
    if (needsLeft(g).includes("trash")) say(g, "That is the garbage truck. RUN.", 6);
    sound(g, "truck");
  }
  if (g.truck) {
    if (g.truck.x < 2240) g.truck.x += dt * Math.min(300, 60 + (2240 - g.truck.x));
    else if ((g.truck.stay -= dt) <= 0) g.truck.x += dt * 330;
    if (g.truck.stay <= 0 && !g.truckDone) {
      g.truckDone = true;
      if (needsLeft(g).includes("trash")) {
        g.missed.push("trash");
        if (g.task?.id === "trash") g.task = null;
        say(g, "The truck is gone. The trash is not. It will be here tomorrow too.", 7);
        sound(g, "bad");
      }
    }
    if (g.truck.x > W + 500) g.truck = null;
  }
  if ((g.carIn -= dt) <= 0) {
    g.cars.push({ x: -300, speed: 330 + Math.random() * 160, sprite: Math.random() < 0.5 ? "car-taxi" : "car-pickup" });
    g.carIn = 9 + Math.random() * 12;
  }
  for (const c of g.cars) c.x += c.speed * dt;
  g.cars = g.cars.filter((c) => c.x < W + 400);
}

export const DOG_STOPS = [{ x: 300, y: 1385 }, { x: 1080, y: 1385 }, { x: 1880, y: 1385 }];

function runTask(g: Game, dt: number) {
  const p = g.player, t = g.task;
  if (!t) return;
  if (t.id === "mow") {
    const mx = p.x + (p.dir === "side" ? p.facing * 52 : 0), my = p.y + (p.dir === "down" ? 40 : p.dir === "up" ? -46 : 0);
    const cx = Math.floor((mx - LAWN.x) / CELL), cy = Math.floor((my - LAWN.y) / CELL);
    let cut = 0;
    for (let i = Math.max(0, cx - 2); i <= Math.min(LAWN_COLS - 1, cx + 2); i++) {
      for (let j = Math.max(0, cy - 2); j <= Math.min(LAWN_ROWS - 1, cy + 2); j++) {
        const d = Math.hypot(LAWN.x + (i + 0.5) * CELL - mx, LAWN.y + (j + 0.5) * CELL - my);
        if (d >= 50 || g.mowed[j * LAWN_COLS + i]) continue;
        g.mowed[j * LAWN_COLS + i] = 1;
        g.mowedCount++;
        cut++;
      }
    }
    if (p.walking) g.mowTrail.push({ x: mx, y: my });
    if (cut) burst(g, mx, my, 2, ["#6E8B3A", "#A5B356", "#4F6A2B"], 150);
    if (g.mowedCount / g.mowed.length > 0.72) {
      g.task = null;
      finishChore(g, "mow", 1);
    }
  } else if (t.id === "vacuum") {
    const before = t.bunnies.length;
    t.bunnies = t.bunnies.filter((b) => {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      // They run, but not very well.
      if (d < 120) {
        b.x += ((b.x - p.x) / (d || 1)) * 70 * dt;
        b.y += ((b.y - p.y) / (d || 1)) * 70 * dt;
        collide(b, 14);
      }
      return d > 52;
    });
    if (t.bunnies.length < before) {
      sound(g, "ping");
      burst(g, p.x, p.y - 10, 8, ["#B9AFA0", "#E2D9C8"], 140);
    }
    if (!t.bunnies.length) {
      g.task = null;
      finishChore(g, "vacuum", 1);
    }
  } else if (t.id === "dog") {
    const d = Math.hypot(p.x - g.dog.x, p.y - g.dog.y);
    g.dog.moving = d > 82;
    if (d > 78) {
      const v = Math.min(330, d * 2.4);
      g.dog.x += ((p.x - g.dog.x) / d) * v * dt;
      g.dog.y += ((p.y - g.dog.y) / d) * v * dt;
      g.dog.facing = Math.sign(p.x - g.dog.x) || 1;
    }
    const s = DOG_STOPS[t.stop];
    if (Math.hypot(p.x - s.x, p.y - s.y) < 74) {
      t.stop++;
      sound(g, "bark");
      burst(g, s.x, s.y - 20, 6, ["#fff"], 150, "heart");
      if (t.stop >= DOG_STOPS.length) {
        g.task = null;
        finishChore(g, "dog", 1);
      }
    }
  }
}

function movePings(g: Game, dt: number) {
  const p = g.player;
  if (g.wifi <= 0 && g.quiet <= 0 && (g.spawnIn -= dt) <= 0) {
    if (g.pings.length < Math.min(8, 3 + g.night)) spawnPing(g);
    const pace = g.mode === "chill" ? 7 : Math.max(1.7, 4.6 - g.night * 0.35 - (g.time / EVENING_MINUTES) * 1.5);
    g.spawnIn = pace * (0.75 + g.rand() * 0.5);
  }
  for (const q of g.pings) {
    const kind = PINGS[q.tier];
    q.age += dt;
    if (q.warn > 0) {
      q.warn -= dt;
      continue;
    }
    const dx = p.x - q.x, dy = p.y - 50 - q.y, d = Math.hypot(dx, dy) || 1;
    const speed = kind.speed * (1 + (g.night - 1) * 0.08), sway = Math.sin(q.age * 3 + q.tier) * (0.55 - q.tier * 0.13);
    const steer = Math.min(1, dt * (q.tier === 3 ? 1.7 : 2.6));
    q.vx += ((dx / d - (dy / d) * sway) * speed - q.vx) * steer;
    q.vy += ((dy / d + (dx / d) * sway) * speed - q.vy) * steer;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.age > kind.life) burst(g, q.x, q.y, 6, [kind.color], 120);
    else if (!g.grab && d < 24 + kind.size * 0.32) {
      q.age = 99;
      g.grab = { tier: q.tier, presses: 0, left: kind.hold, text: q.text };
      g.flow = 0;
      g.shake = 0.1 + q.tier * 0.1;
      sound(g, "hit");
    }
  }
  g.pings = g.pings.filter((q) => q.age <= PINGS[q.tier].life);
  if (g.grab && (g.grab.left -= dt) <= 0) {
    const kind = PINGS[g.grab.tier];
    if (g.grab.tier === 3) g.stats.urgentHits++;
    g.stats.hits++;
    if (g.mode !== "chill") g.time += kind.minutes;
    addFeels(g, kind.feels);
    g.work *= 0.5;
    float(g, `${g.grab.text}  -${kind.minutes} min`, false);
    burst(g, p.x, p.y - 60, 10, [kind.color, "#2F2A24"], 200);
    sound(g, "bad");
    g.grab = null;
  }
}

export function update(g: Game, dt: number, input: Input) {
  g.elapsed += dt;
  g.shake = Math.max(0, g.shake - dt);
  g.particles = g.particles.filter((q) => (q.age += dt) < q.life);
  for (const q of g.particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += q.gravity * dt;
  }
  g.floaters = g.floaters.filter((f) => (f.age += dt) < 2);
  g.messageFor = Math.max(0, g.messageFor - dt);
  g.roomFor = Math.max(0, g.roomFor - dt);
  // Every endless night feels a little shorter than the one before.
  const clock = g.mode === "chill" ? 0 : dt * MINUTES_PER_SECOND * (1 + (g.night - 1) * 0.14);
  if (g.phase === "mini") {
    g.time += clock;
    if (g.mode !== "chill" && g.time >= EVENING_MINUTES) settle(g);
    return;
  }
  if (g.phase !== "play") return;
  g.time += clock;
  g.pulse = Math.max(0, g.pulse - dt);
  g.pulseCooldown = Math.max(0, g.pulseCooldown - dt);
  g.grassCooldown = Math.max(0, g.grassCooldown - dt);

  const p = g.player;
  p.boost = Math.max(0, p.boost - dt);
  const len = Math.hypot(input.dx, input.dy);
  p.walking = len > 0.15;
  if (p.walking) {
    const load = g.grab ? 0.5 : g.task?.id === "mow" ? 0.86 : g.task ? 0.94 : 1;
    const v = (272 * load * (p.boost > 0 ? 1.28 : 1) * Math.min(1, len)) / len;
    p.x += input.dx * v * dt;
    p.y += input.dy * v * dt;
    p.step += dt * 9;
    if (Math.abs(input.dx) > Math.abs(input.dy) * 0.8) {
      p.dir = "side";
      p.facing = Math.sign(input.dx);
    } else p.dir = input.dy > 0 ? "down" : "up";
  } else p.step = 0;
  const dd = Math.hypot(p.x - DESK.x, p.y - DESK.y) || 1;
  if (!finished(g) && dd < 62) {
    p.x = DESK.x + ((p.x - DESK.x) / dd) * 62;
    p.y = DESK.y + ((p.y - DESK.y) / dd) * 62;
  }
  collide(p, 15);
  collide(p, 15);
  p.x = Math.max(24, Math.min(W - 24, p.x));
  p.y = Math.max(150, Math.min(H - 110, p.y));

  const room = roomAt(p.x, p.y);
  if (room && room !== g.room) {
    g.room = room;
    g.roomFor = 2.2;
  }

  // Deep work: slow to start, fast once you are in it.
  g.working = input.act && !p.walking && !g.grab && !g.task && nearDesk(g) && !finished(g) && !g.catOnDesk && g.power <= 0;
  if (g.working) {
    p.dir = "up";
    g.ignored = 0;
    g.flow = Math.min(1, g.flow + dt / 9);
    g.stats.bestFlow = Math.max(g.stats.bestFlow, g.flow);
    g.work += (dt / STEP_SECONDS) * (1 + g.flow) * (g.feels > 70 ? 0.7 : 1);
    addFeels(g, -2.5 * dt);
    if (Math.random() < dt * 5) {
      g.particles.push({
        x: DESK.x + (Math.random() - 0.5) * 120, y: DESK.y - 60 - Math.random() * 80, vx: (Math.random() - 0.5) * 60, vy: -90,
        age: 0, life: 0.9, size: 9, color: Math.random() < 0.5 ? "#FAF4E6" : "#E8C547", gravity: 40,
      });
    }
    if (g.work >= 1) finishStep(g);
  } else {
    g.flow = Math.max(0, g.flow - dt * 0.5);
    if (!finished(g)) g.ignored += clock;
    if (g.ignored > GROW_AFTER && g.grown < 3 && !finished(g)) {
      g.ignored = 0;
      g.grown++;
      g.steps++;
      g.shake = 0.35;
      sound(g, "project");
      say(g, "You avoided it for an hour, so it grew. That is how it works.", 6);
    }
  }

  // Touching grass wipes the larp.
  const canTouch = input.act && !p.walking && !g.task && !g.grab && g.grassCooldown <= 0 && onGrass(p.x, p.y) && !nearest(g) && !nearPet(g, g.dog);
  g.grass = canTouch ? g.grass + dt / 1.5 : 0;
  if (g.grass >= 1) {
    g.grass = 0;
    g.grassCooldown = GRASS_COOLDOWN;
    g.feels = 0;
    g.stats.grass++;
    burst(g, p.x, p.y - 10, 26, ["#6E8B3A", "#A5B356", "#4F6A2B", "#E8C547"], 280);
    burst(g, p.x, p.y - 30, 5, ["#fff"], 170, "clover");
    float(g, "You touched grass. Larp reset.", true);
    sound(g, "good");
  }

  movePet(g.cat, dt, 70, () => ([[1240, 890], [1460, 700], [1190, 880], [1465, 900], [1345, 585]] as [number, number][])[Math.floor(Math.random() * 5)]);
  if (g.task?.id !== "dog") movePet(g.dog, dt, 95, () => [540 + Math.random() * 210, 500 + Math.random() * 420]);
  runTask(g, dt);
  if (g.phase !== "play") return;
  runEvents(g, dt);
  if (g.phase !== "play") return;

  for (const [i, n] of NOTES.entries()) {
    if (g.notes[i] || Math.hypot(n.x - p.x, n.y - p.y) >= 46) continue;
    g.notes[i] = true;
    g.stats.bonus += 40;
    sound(g, "good");
    burst(g, n.x, n.y - 20, 8, ["#E8C547", "#FAF4E6"], 180);
    say(g, `Sticky note: "${n.text}"`, 10);
  }
  movePings(g, dt);
  checkChallenges(g);
  settle(g);
}

export function score(g: Game, legit: boolean): number {
  const all = finished(g) && needsLeft(g).length === 0;
  const left = all && g.mode !== "chill" ? Math.max(0, EVENING_MINUTES - g.time) : 0;
  const chores = g.needs.filter((id) => g.choresDone.includes(id) && !g.missed.includes(id)).length;
  const base = g.done * 100 + chores * 200 + left * 4 + g.won.length * 150 + g.stats.bonus - g.stats.hits * 15 - g.larps.length * 60 - g.stats.away * 40;
  return Math.max(0, Math.round(base * (legit ? 1.2 : 1)));
}
