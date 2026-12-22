/** Everything an evening remembers, and how a new one starts. */
import { NOTES, STEP_COUNT, type ChallengeId, type ChoreId, type EventId, type HeroId, type Plan } from "../content";
import { LAWN } from "../world";
import { rng, tonight } from "./seed";

/** The evening runs from 19:00 to midnight. */
export const EVENING_MINUTES = 300;
export const MAX_DEBT = 5;
export const CELL = 23;
export const LAWN_COLS = Math.floor(LAWN.w / CELL);
export const LAWN_ROWS = Math.floor(LAWN.h / CELL);

export type Mode = "daily" | "endless" | "chill";
export type Phase = "play" | "ask" | "mini" | "call" | "mirror" | "mom" | "over";
export type Station = { kind: "chore" | "spot" | "breaker" | "van"; id: string; name: string; x: number; y: number };
export type Ping = { x: number; y: number; vx: number; vy: number; tier: number; text: string; age: number; warn: number };
export type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string; sprite?: string; gravity: number };
export type Floater = { x: number; y: number; text: string; good: boolean; age: number };
export type Pet = { x: number; y: number; tx: number; ty: number; wait: number; facing: number; moving: boolean; happy: number };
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

export const pet = (x: number, y: number): Pet => ({ x, y, tx: x, ty: y, wait: 2, facing: 1, moving: false, happy: 0 });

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
