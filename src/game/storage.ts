import type { HeroId } from "./content";

/** Everything the game remembers about you. It never leaves this browser. */
export type Save = {
  excuses: string[];
  best: Record<string, number>;
  badges: string[];
  hero: HeroId;
  task: string;
  muted: boolean;
  plays: { day: string; count: number };
  /** The real next step you left with, so the game can ask about it. */
  promise: { task: string; step: string; day: string; kept?: boolean } | null;
  kept: number;
};

const KEY = "larping-productive-2";
const EMPTY: Save = {
  excuses: [], best: {}, badges: [], hero: "a", task: "", muted: false, plays: { day: "", count: 0 }, promise: null, kept: 0,
};
let cache: Save | null = null;
const listeners = new Set<() => void>();

export const today = () => new Date().toISOString().slice(0, 10);

export function load(): Save {
  if (cache) return cache;
  let save = EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object") {
      save = { ...EMPTY, ...raw };
      if (!Array.isArray(save.excuses)) save.excuses = [];
      if (!Array.isArray(save.badges)) save.badges = [];
      if (!save.best || typeof save.best !== "object") save.best = {};
      if (!save.plays || typeof save.plays.count !== "number") save.plays = EMPTY.plays;
      if (!"abcd".includes(save.hero)) save.hero = "a";
    }
  } catch {}
  cache = save;
  return save;
}

export function update(change: Partial<Save>) {
  cache = { ...load(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const serverSave = () => EMPTY;

export function rememberExcuse(text: string) {
  update({ excuses: [...load().excuses, text.slice(0, 280)].slice(-12) });
}

/** Saves the score and returns true when it is a new best. */
export function recordScore(key: string, value: number): boolean {
  const { best } = load();
  if (value <= (best[key] ?? 0)) return false;
  update({ best: { ...best, [key]: value } });
  return true;
}

/** Counts today's evenings and returns which one this is. */
export function countPlay(): number {
  const { plays } = load(), day = today();
  const count = plays.day === day ? plays.count + 1 : 1;
  update({ plays: { day, count } });
  return count;
}
