/** Everything an evening remembers, and how a new one starts. */

import { NOTES, type ChallengeId, type ChoreId, type EventId, type HelperId, type HeroId, type LureId, type Plan } from "../content";
import { LAWN, spotOf } from "../world";
import { rng, tonight } from "./seed";

/** You come home at half past two. The day runs until midnight. */
const START = 14 * 60 + 30;
export const EVENING_MINUTES = 570;
const part = (v: number) => Math.max(0, Math.min(1, v));
/** Days without a clock still get their sunset. */
export const skyTime = (g: Game) => (g.mode === "chill" ? Math.min(540, g.elapsed * 1.15) : g.time);
/** 1 while the sun is high, 0 when it is gone. */
export const daylight = (time: number) => part(1 - (time - 130) / 105);
/** 0 at sunset, 1 when it is properly dark. */
export const nightfall = (time: number) => part((time - 205) / 125);
export const BOSS_HP = 16;
/** From here on the boss is small, and runs. */
export const CHASE_HP = 3;
/** From here on he is angry, and throws things. */
export const ANGRY_HP = 10;
export const MAX_LEFT = 9;
export const CLIMB = 0.7;
const CELL = 23;
export const LAWN_CELL = CELL;
export const LAWN_COLS = Math.floor(LAWN.w / CELL);
export const LAWN_ROWS = Math.floor(LAWN.h / CELL);

export type Mode = "daily" | "endless" | "chill";
export type Phase = "drive" | "play" | "mini" | "call" | "mirror" | "mom" | "send" | "over";
export type Dir = "up" | "down" | "left" | "right";
export type Ping = { x: number; y: number; vx: number; vy: number; tier: number; text: string; age: number; warn: number };
/** `y0` is where it was born, so the view from inside knows how high it flies. */
export type Particle = { x: number; y: number; y0: number; vx: number; vy: number; age: number; life: number; size: number; color: string; sprite?: string; gravity: number; spin: number };
export type Floater = { x: number; y: number; text: string; good: boolean; age: number };
/** Something flying from A to the boss: paper when it is legit, a mask when it is larp. */
export type Flyer = { x: number; y: number; age: number; time: number; sprite: string; damage: number };
export type Ball = { x: number; y: number; tx: number; ty: number; age: number; time: number };
/** A short film played once in the world: a shock wave, a cloud of dust, a hit. `z` is its height above the floor. */
export type Show = { name: "ring" | "fire" | "dust" | "shock" | "blast" | "hit"; x: number; y: number; z: number; size: number; age: number; life: number; color: string; flat: boolean };
export type LureState = { id: LureId; awake: number; asleep: number; pulling: boolean; spoke: boolean };
export type Pet = { x: number; y: number; tx: number; ty: number; wait: number; facing: number; moving: boolean; happy: number };
export type Input = { dx: number; dy: number; act: boolean };
export type WorldTask = { id: "trash" } | { id: "mow" } | { id: "vacuum"; bunnies: { x: number; y: number }[] } | { id: "dog"; stop: number };
export type Boss = {
  x: number; y: number; hp: number; facing: number; moving: boolean; pose: string; poseFor: number;
  goal: { x: number; y: number }; wait: number; throwIn: number; caught: number; drop: number;
};
export type Duel = { keys: Dir[]; at: number; left: number; limit: number; flawless: boolean };

export type Game = {
  mode: Mode; night: number; hero: HeroId; plan: Plan; rand: () => number;
  phase: Phase; time: number; elapsed: number; freeze: number;
  player: { x: number; y: number; dir: "down" | "up" | "side"; facing: number; walking: boolean; vx: number; vy: number; step: number; boost: number; pose: string; poseFor: number; stun: number };
  boss: Boss; duel: Duel | null; streak: number; typed: number;
  /** Lines typed since he last threw you out, and how long he will sit on the keyboard. */
  rounds: number; blocked: number; knock: { dx: number; dy: number; left: number } | null;
  /** Tomorrow You phones at least once every evening. `ring` counts down to picking up. */
  called: boolean; ring: number;
  dog: Pet; cat: Pet;
  /** Yours. `v` is how fast it goes, `parking` counts down while it rolls into its place. */
  car: { x: number; y: number; a: number; v: number; parking: number };
  torch: boolean; torchOn: boolean;
  /** Counts down while you are on the stairs. Halfway there you are on the other floor. */
  climb: number; climbed: number;
  legit: ChoreId[]; choresDone: ChoreId[]; missed: ChoreId[]; helpers: HelperId[];
  /** Real steps finished: every hit on the boss that came from work. */
  steps: number; damage: number;
  /** How complete the costume is, 0 to 100. */
  feels: number; vibes: number; larps: string[];
  lures: LureState[]; trance: { id: LureId; left: number } | null;
  pings: Ping[]; spawnIn: number; quiet: number;
  grab: { tier: number; presses: number; left: number; text: string } | null;
  pulse: number; pulseCooldown: number; grass: number; grassCooldown: number; mirrorCooldown: number;
  task: WorldTask | null; mowed: Uint8Array; mowedCount: number; mowTrail: { x: number; y: number }[];
  mini: ChoreId | null;
  events: { id: EventId; at: number }[]; power: number; wifi: number; catOnDesk: boolean;
  van: { x: number; stay: number; served: boolean } | null; truck: { x: number; stay: number } | null; truckDone: boolean;
  cars: { x: number; y: number; dir: 1 | -1; speed: number; v: number; sprite: string; honked: boolean }[]; carIn: number;
  notes: boolean[]; petted: { dog: boolean; cat: boolean };
  challenges: ChallengeId[]; won: ChallengeId[]; wonAt: number;
  stats: {
    hits: number; urgentHits: number; resets: number; sent: number; grass: number; perfect: number; mirror: number; combo: number; bonus: number;
    away: number; bonked: number; thrown: number;
  };
  flyers: Flyer[]; balls: Ball[]; shows: Show[]; particles: Particle[]; floaters: Floater[]; shake: number; flash: number;
  stamp: { legit: boolean; text: string; age: number } | null;
  message: string; messageFor: number; room: string; roomFor: number; sounds: string[];
};

const pet = (x: number, y: number): Pet => ({ x, y, tx: x, ty: y, wait: 2, facing: 1, moving: false, happy: 0 });

export function createGame(o: { mode: Mode; night: number; left?: number; seed: number; hero: HeroId; plan: Plan; drive?: boolean }): Game {
  const night = tonight(o.seed), spot = spotOf(o.plan.task), at = { x: spot.x, y: spot.y };
  return {
    mode: o.mode, night: o.night, hero: o.hero, plan: o.plan, rand: rng(o.seed),
    phase: o.drive ? "drive" : "play", time: 0, elapsed: 0, freeze: 0,
    car: o.drive ? { x: 40, y: 1585, a: 0, v: 170, parking: 0 } : { x: 2428, y: 850, a: -Math.PI / 2, v: 0, parking: 0 }, torch: false, torchOn: false,
    player: { x: o.drive ? 40 : 1465, y: o.drive ? 1585 : 890, dir: "down", facing: 1, walking: false, vx: 0, vy: 0, step: 0, boost: 0, pose: "", poseFor: 0, stun: 0 },
    boss: {
      ...at, hp: BOSS_HP + Math.min(4, Math.ceil((o.left ?? 0) / 2)), facing: 1, moving: false, pose: "", poseFor: 0, goal: { ...at }, wait: 0,
      throwIn: 4, caught: 0, drop: 1.2,
    },
    duel: null, streak: 0, typed: 0, rounds: 0, blocked: 0, knock: null, called: false, ring: 0, climb: 0, climbed: 0, dog: pet(690, 560), cat: pet(1345, 585),
    legit: night.legit, choresDone: [], missed: [], helpers: [], steps: 0, damage: 0, feels: 0, vibes: 0, larps: [],
    lures: night.lures.map((id) => ({ id, awake: 0, asleep: 0, pulling: false, spoke: false })), trance: null,
    pings: [], spawnIn: 11, quiet: 0, grab: null, pulse: 0, pulseCooldown: 0, grass: 0, grassCooldown: 0, mirrorCooldown: 0,
    task: null, mowed: new Uint8Array(LAWN_COLS * LAWN_ROWS), mowedCount: 0, mowTrail: [], mini: null,
    events: night.events.filter((e) => e.id !== "cat" || spot.x === 1765), power: 0, wifi: 0, catOnDesk: false, van: null, truck: null, truckDone: false, cars: [], carIn: 0.5,
    notes: NOTES.map(() => false), petted: { dog: false, cat: false }, challenges: night.challenges, won: [], wonAt: -1,
    stats: { hits: 0, urgentHits: 0, resets: 0, sent: 0, grass: 0, perfect: 0, mirror: 0, combo: 0, bonus: 0, away: 0, bonked: 0, thrown: 0 },
    flyers: [], balls: [], shows: [], particles: [], floaters: [], shake: 0, flash: 0, stamp: null, message: "", messageFor: 0, room: "", roomFor: 0, sounds: [],
  };
}

export { pet };

export function clockLabel(time: number): string {
  const total = START + Math.min(EVENING_MINUTES, Math.floor(time));
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** 1: smug at your desk. 2: angry and throwing. 3: small and running away. */
export const bossPhase = (g: Game): 1 | 2 | 3 => (g.boss.hp <= CHASE_HP ? 3 : g.boss.hp <= ANGRY_HP ? 2 : 1);
export const legitLeft = (g: Game) => g.legit.filter((id) => !g.choresDone.includes(id) && !g.missed.includes(id));
export const beaten = (g: Game) => g.boss.hp <= 0;
export const stepName = (g: Game) => g.plan.steps[Math.min(g.steps, g.plan.steps.length - 2)];

/** What the mirror shows: the truth, not the feeling. */
export function reflection(g: Game): "guru" | "proud" | "tom" {
  if (g.feels >= 45 || g.larps.length > g.damage) return "guru";
  return g.damage >= 5 ? "proud" : "tom";
}
