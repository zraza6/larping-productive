import { DISTRACTIONS, type Evening, type LocationId, type Quest } from "./content";

export const W = 960;
export const H = 600;
/** The evening runs from 19:00 to midnight. */
export const EVENING_MINUTES = 300;
const MINUTES_PER_SECOND = 2.5;
const STEP_SECONDS = 4;
const PULSE_COOLDOWN = 4;
export const PULSE_RADIUS = 130;
/** Leave the project alone this long (in-game minutes) and it grows. */
const GROW_AFTER = 45;
export const MAX_DEBT = 4;

export type Rect = { x: number; y: number; w: number; h: number };
export type Spot = { x: number; y: number; quest: Quest; used: boolean };
export type Distraction = { x: number; y: number; vx: number; vy: number; label: string; age: number };
export type Phase = "play" | "quest" | "call" | "over";
export type Floater = { x: number; y: number; text: string; good: boolean; age: number };

export type Input = { dx: number; dy: number; work: boolean };

export type Game = {
  evening: Evening;
  night: number;
  rand: () => number;
  phase: Phase;
  time: number;
  elapsed: number;
  player: { x: number; y: number; facing: number; stun: number; walking: boolean };
  monster: { x: number; y: number };
  furniture: Rect[];
  clutter: Rect[];
  spots: Spot[];
  distractions: Distraction[];
  floaters: Floater[];
  spawnIn: number;
  pulse: number;
  pulseCooldown: number;
  feels: number;
  steps: number;
  done: number;
  work: number;
  working: boolean;
  ignored: number;
  grown: number;
  activeSpot: number;
  larps: string[];
  refused: number;
  legit: number;
  hits: number;
  calls: number;
  message: string;
  messageFor: number;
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

function shuffle<T>(list: T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const SPOTS = [
  [150, 175], [480, 130], [810, 175], [140, 465], [480, 525], [820, 465],
] as const;

const FURNITURE: Record<LocationId, Rect[]> = {
  bedroom: [{ x: 615, y: 92, w: 105, h: 140 }, { x: 250, y: 92, w: 90, h: 46 }],
  library: [{ x: 250, y: 215, w: 38, h: 180 }, { x: 672, y: 215, w: 38, h: 180 }],
  cafe: [
    { x: 275, y: 195, w: 58, h: 58 }, { x: 627, y: 195, w: 58, h: 58 },
    { x: 275, y: 415, w: 58, h: 58 }, { x: 627, y: 415, w: 58, h: 58 },
  ],
};

const CLUTTER: Rect[] = [
  { x: 372, y: 205, w: 50, h: 36 }, { x: 552, y: 440, w: 50, h: 36 },
  { x: 745, y: 300, w: 50, h: 36 }, { x: 170, y: 305, w: 50, h: 36 },
];

export function createGame(evening: Evening, seed: number, night = 1, debt = 0): Game {
  const rand = rng(seed);
  const larps = shuffle(evening.quests.filter((q) => q.larp), rand).slice(0, 4);
  const legit = shuffle(evening.quests.filter((q) => !q.larp), rand).slice(0, 2);
  const quests = shuffle([...larps, ...legit], rand);
  return {
    evening, night, rand,
    phase: "play",
    time: 0,
    elapsed: 0,
    player: { x: 390, y: 440, facing: 1, stun: 0, walking: false },
    monster: { x: 480, y: 325 },
    furniture: FURNITURE[evening.location],
    clutter: CLUTTER.slice(0, debt),
    spots: SPOTS.map(([x, y], i) => ({ x, y, quest: quests[i], used: false })),
    distractions: [],
    floaters: [],
    spawnIn: 4,
    pulse: 0,
    pulseCooldown: 0,
    feels: 10,
    steps: 8 + debt,
    done: 0,
    work: 0,
    working: false,
    ignored: 0,
    grown: 0,
    activeSpot: -1,
    larps: [],
    refused: 0,
    legit: 0,
    hits: 0,
    calls: 0,
    message: evening.intro,
    messageFor: 6,
  };
}

export function monsterRadius(g: Game): number {
  return Math.min(78, 26 + (g.steps - g.done) * 3.2);
}

export function clockLabel(time: number): string {
  const total = 19 * 60 + Math.min(EVENING_MINUTES, Math.floor(time));
  const h = Math.floor(total / 60) % 24;
  return `${String(h).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function stepName(g: Game): string {
  const names = g.evening.steps;
  // However long the project gets, the last step is always the one that ships it.
  return g.done >= g.steps - 1 ? names[names.length - 1] : names[Math.min(g.done, names.length - 2)];
}

function say(g: Game, message: string, seconds = 4) {
  g.message = message;
  g.messageFor = seconds;
}

function float(g: Game, text: string, good: boolean, x = g.player.x, y = g.player.y - 30) {
  g.floaters.push({ x, y, text, good, age: 0 });
}

function addFeels(g: Game, amount: number) {
  g.feels = Math.max(0, Math.min(100, g.feels + amount));
}

function finishStep(g: Game) {
  const name = stepName(g);
  g.done++;
  g.work = 0;
  g.ignored = 0;
  float(g, `Done: ${name}`, true, g.monster.x, g.monster.y - monsterRadius(g) - 22);
}

/** Checks everything that can end or interrupt the evening. */
function settle(g: Game) {
  if (g.done >= g.steps || g.time >= EVENING_MINUTES) {
    g.phase = "over";
    g.working = false;
  } else if (g.feels >= 100) {
    g.phase = "call";
    g.calls++;
    g.working = false;
  }
}

function pushOut(p: { x: number; y: number }, r: Rect, radius: number) {
  const nx = Math.max(r.x, Math.min(p.x, r.x + r.w));
  const ny = Math.max(r.y, Math.min(p.y, r.y + r.h));
  const dx = p.x - nx;
  const dy = p.y - ny;
  const d = Math.hypot(dx, dy);
  if (d >= radius) return;
  if (d > 0) {
    p.x = nx + (dx / d) * radius;
    p.y = ny + (dy / d) * radius;
    return;
  }
  const left = p.x - r.x, right = r.x + r.w - p.x, top = p.y - r.y, bottom = r.y + r.h - p.y;
  const m = Math.min(left, right, top, bottom);
  if (m === left) p.x = r.x - radius;
  else if (m === right) p.x = r.x + r.w + radius;
  else if (m === top) p.y = r.y - radius;
  else p.y = r.y + r.h + radius;
}

export function nearSpot(g: Game): number {
  return g.spots.findIndex((s) => !s.used && Math.hypot(s.x - g.player.x, s.y - g.player.y) < 68);
}

export function nearMonster(g: Game): boolean {
  return Math.hypot(g.monster.x - g.player.x, g.monster.y - g.player.y) < monsterRadius(g) + 66;
}

export function openSpot(g: Game) {
  if (g.phase !== "play" || g.player.stun > 0) return;
  const i = nearSpot(g);
  if (i < 0) return;
  g.activeSpot = i;
  g.phase = "quest";
}

export function answerQuest(g: Game, accept: boolean) {
  const spot = g.spots[g.activeSpot];
  if (g.phase !== "quest" || !spot) return;
  spot.used = true;
  g.activeSpot = -1;
  g.phase = "play";
  const { quest } = spot;
  if (accept && quest.larp) {
    g.time += 35;
    g.larps.push(quest.title);
    addFeels(g, 30);
    float(g, "LARP  +30 feels productive", false);
    say(g, quest.reveal, 5);
  } else if (accept) {
    g.time += 12;
    g.legit++;
    addFeels(g, -10);
    say(g, `Legit. ${quest.reveal}`, 5);
    finishStep(g);
    if (g.done < g.steps) g.done++;
    float(g, "LEGIT  2 steps at once", true);
  } else if (quest.larp) {
    g.refused++;
    addFeels(g, -15);
    float(g, "Good call", true);
    say(g, "You saw through it. That was a larp.");
  } else {
    addFeels(g, 5);
    say(g, "That one was real work. It only looked boring.");
  }
  settle(g);
}

export function notNow(g: Game) {
  if (g.phase !== "play" || g.pulseCooldown > 0) return;
  g.pulse = 0.4;
  g.pulseCooldown = PULSE_COOLDOWN;
  g.distractions = g.distractions.filter((d) => Math.hypot(d.x - g.player.x, d.y - g.player.y) > PULSE_RADIUS);
  float(g, "Not now.", true);
}

export function resolveCall(g: Game, legit: boolean) {
  if (g.phase !== "call") return;
  if (legit) {
    g.feels = 25;
    g.time = Math.max(0, g.time - 25);
    say(g, "Tomorrow You believes you. You get 25 minutes back.");
  } else {
    g.feels = 60;
    g.steps++;
    say(g, "Tomorrow You hangs up. The project grew.");
  }
  g.distractions = [];
  g.spawnIn = 2.5;
  g.player.stun = 0;
  g.phase = "play";
}

export function update(g: Game, dt: number, input: Input) {
  if (g.phase !== "play") return;
  g.elapsed += dt;
  g.time += dt * MINUTES_PER_SECOND;
  g.pulse = Math.max(0, g.pulse - dt);
  g.pulseCooldown = Math.max(0, g.pulseCooldown - dt);
  g.messageFor = Math.max(0, g.messageFor - dt);
  g.floaters = g.floaters.filter((f) => (f.age += dt) < 1.8);

  const p = g.player;
  p.stun = Math.max(0, p.stun - dt);
  const len = Math.hypot(input.dx, input.dy);
  p.walking = len > 0.1 && p.stun === 0;
  if (p.walking) {
    const speed = 215 / Math.max(1, len);
    p.x += input.dx * speed * dt;
    p.y += input.dy * speed * dt;
    if (Math.abs(input.dx) > 0.1) p.facing = Math.sign(input.dx);
  }
  for (const r of g.furniture) pushOut(p, r, 15);
  for (const r of g.clutter) pushOut(p, r, 15);
  for (const s of g.spots) pushOut(p, { x: s.x - 28, y: s.y - 20, w: 56, h: 40 }, 15);
  const mr = monsterRadius(g) + 15;
  const md = Math.hypot(p.x - g.monster.x, p.y - g.monster.y) || 1;
  if (md < mr) {
    p.x = g.monster.x + ((p.x - g.monster.x) / md) * mr;
    p.y = g.monster.y + ((p.y - g.monster.y) / md) * mr;
  }
  p.x = Math.max(45, Math.min(W - 45, p.x));
  p.y = Math.max(100, Math.min(H - 35, p.y));

  g.working = input.work && !p.walking && p.stun === 0 && nearMonster(g);
  if (g.working) {
    g.ignored = 0;
    g.work += dt / STEP_SECONDS;
    addFeels(g, -2 * dt);
    if (g.work >= 1) finishStep(g);
  } else {
    g.ignored += dt * MINUTES_PER_SECOND;
    if (g.ignored > GROW_AFTER && g.grown < 3) {
      g.ignored = 0;
      g.grown++;
      g.steps++;
      float(g, "It grew.", false, g.monster.x, g.monster.y - monsterRadius(g) - 22);
      say(g, "You avoided the project, so it got bigger. That is how it works.");
    }
  }

  g.spawnIn -= dt;
  const cap = Math.min(9, 4 + g.night);
  if (g.spawnIn <= 0) {
    if (g.distractions.length < cap) {
      const side = Math.floor(g.rand() * 4);
      g.distractions.push({
        x: side === 0 ? 0 : side === 1 ? W : g.rand() * W,
        y: side === 2 ? 60 : side === 3 ? H : 60 + g.rand() * (H - 60),
        vx: 0, vy: 0, age: 0,
        label: DISTRACTIONS[Math.floor(g.rand() * DISTRACTIONS.length)],
      });
    }
    g.spawnIn = Math.max(1.1, 3 - g.night * 0.2 - g.time / 300) * (0.8 + g.rand() * 0.4);
  }
  const top = Math.min(150, 80 + g.night * 7 + g.time / 10);
  for (const d of g.distractions) {
    d.age += dt;
    const dx = p.x - d.x, dy = p.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    const sway = Math.sin(d.age * 3 + d.label.length) * 0.5;
    d.vx += ((dx / dist - (dy / dist) * sway) * top - d.vx) * Math.min(1, dt * 2.5);
    d.vy += ((dy / dist + (dx / dist) * sway) * top - d.vy) * Math.min(1, dt * 2.5);
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (dist < 26) {
      d.age = -1;
      g.hits++;
      g.time += 10;
      g.work *= 0.4;
      p.stun = 0.5;
      addFeels(g, 9);
      float(g, `${d.label}  -10 min`, false);
    }
  }
  g.distractions = g.distractions.filter((d) => d.age >= 0);
  settle(g);
}

export function score(g: Game, legit: boolean): number {
  const left = g.done >= g.steps ? Math.max(0, EVENING_MINUTES - g.time) : 0;
  const base = g.done * 100 + left * 4 + g.refused * 80 + g.legit * 150 - g.hits * 10 - g.larps.length * 30;
  return Math.max(0, Math.round(base * (legit ? 1.25 : 1)));
}
