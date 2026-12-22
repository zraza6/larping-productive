/** Seeded randomness: the reason tonight is the same for everyone. */

import { CHALLENGES, CHORES, EVENTS, LURES, sameThing, type ChallengeId, type ChoreId, type EventId, type LureId } from "../content";
import { upstairs } from "../world";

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

export type Tonight = { legit: ChoreId[]; lures: LureId[]; challenges: ChallengeId[]; events: { id: EventId; at: number }[] };

/** Three real chores, ten living objects, three challenges and three surprises. */
export function tonight(seed: number): Tonight {
  const rand = rng(seed ^ 0x5bd1e995);
  // At most one long walk around the property, so an evening stays short.
  const pool = shuffle(CHORES, rand);
  const legit = [...pool.filter((c) => c.play !== "world").slice(0, 2), pool.find((c) => c.play === "world" || c.play === "stop" || c.play === "sort")!]
    .map((c) => c.id);
  // Most evenings send you up the stairs once.
  const high = pool.filter(upstairs);
  if (rand() < 0.7 && !high.some((c) => legit.includes(c.id))) legit[1] = high[0].id;
  while (new Set(legit).size < 3) legit[2] = CHORES[Math.floor(rand() * CHORES.length)].id;
  const near = (l: (typeof LURES)[number]) => legit.some((id) => {
    const c = CHORES.find((x) => x.id === id)!;
    return sameThing(l.id, id) || Math.hypot(c.x - l.x, c.y - l.y) < 120;
  });
  // Two charming things never share a corner.
  const alive: (typeof LURES)[number][] = [];
  // Seven downstairs, three upstairs.
  const room = [7, 3];
  for (const l of shuffle(LURES.filter((x) => !near(x)), rand)) {
    if (room[Number(upstairs(l))] > 0 && alive.every((a) => Math.hypot(a.x - l.x, a.y - l.y) > 150)) {
      alive.push(l);
      room[Number(upstairs(l))]--;
    }
  }
  const lures = alive.map((l) => l.id);
  const challenges = shuffle(Object.keys(CHALLENGES) as ChallengeId[], rand).slice(0, 3);
  const events = shuffle(Object.keys(EVENTS) as EventId[], rand).slice(0, 3)
    // A power cut is only fun when it is dark.
    .sort((a, b) => Number(a === "power") - Number(b === "power")).map((id, i) => ({ id, at: [95, 215, 335][i] + rand() * 30 }));
  return { legit, lures, challenges, events };
}
