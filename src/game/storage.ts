import { TASKS, type HeroId, type TaskId } from "./content";

/** Everything the game remembers about you. It never leaves this browser. */
export type Save = {
  best: Record<string, number>;
  badges: string[];
  hero: HeroId;
  task: TaskId;
  muted: boolean;
  /** Where you watch from: above the house, behind your shoulder, or through your own eyes. */
  view: "top" | "behind" | "eyes";
  plays: { day: string; count: number };
  /** The real next step you left with, so the game can ask about it. */
  promise: { task: TaskId; step: string; day: string; kept?: boolean } | null;
  kept: number;
};

const KEY = "larping-productive-3";
const EMPTY: Save = {
  best: {}, badges: [], hero: "b", task: "project", muted: false, view: "behind", plays: { day: "", count: 0 }, promise: null, kept: 0,
};
let cache: Save | null = null;
const listeners = new Set<() => void>();

export const today = () => new Date().toISOString().slice(0, 10);

export function load(): Save {
  if (cache) return cache;
  let save = EMPTY;
  try {
    // A phone starts with the light view. Everybody can change it.
    if (matchMedia("(pointer: coarse)").matches) save = { ...EMPTY, view: "top" };
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object") {
      save = { ...EMPTY, ...raw };
      if (!Array.isArray(save.badges)) save.badges = [];
      if (!save.best || typeof save.best !== "object") save.best = {};
      if (!save.plays || typeof save.plays.count !== "number") save.plays = EMPTY.plays;
      if (!"abcd".includes(save.hero)) save.hero = "b";
      if (!["top", "behind", "eyes"].includes(save.view)) save.view = "top";
      if (!TASKS.some((t) => t.id === save.task)) save.task = "project";
      if (save.promise && !TASKS.some((t) => t.id === save.promise!.task)) save.promise = null;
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
