/** Seeded randomness: the reason tonight is the same for everyone. */
import { CHALLENGES, CHORES, EVENTS, type ChallengeId, type ChoreId, type EventId } from "../content";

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
