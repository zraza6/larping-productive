/** What answers when the AI is missing, slow or out of quota. The player never sees an error. */

import { STEP_COUNT, task, type Plan, type TaskId } from "./content";

/** What really happened tonight, so nobody can be fooled by a nice speech. */
export type Facts = {
  task: TaskId;
  won: boolean;
  /** Hits that came from real work. */
  damage: number;
  steps: string[];
  chores: string[];
  larps: string[];
  hits: number;
  away: number;
  /** How many times the boss threw them away from the desk. */
  thrown: number;
  next: string;
};

export type Source = "ai" | "rules";
export type Answer = { text: string; legit: boolean; reply: string };
export type Answers = { options: Answer[]; source: Source };
export type Verdict = { legit: boolean; reply: string; source: Source };
export type Dinner = { dish: string; stars: number; reply: string; source: Source };

const pick = <T>(list: T[], n: number) => list[Math.abs(n) % list.length];

export function planLocally(id: TaskId): Plan {
  const t = task(id);
  return { task: id, name: t.name, steps: t.steps.slice(0, STEP_COUNT), pings: [], source: "rules" };
}

/** One honest answer and two larps, made from what the player did. */
export function answersLocally(f: Facts): Answers {
  const larp = f.larps[f.larps.length - 1], n = f.larps.length + f.damage + f.hits;
  const honest: Answer = larp
    ? { text: `I got lost in ${larp}. Work scared me.`, legit: true, reply: `Thank you. I can work with that. Next: ${f.next.toLowerCase()}.` }
    : f.thrown && f.steps.length
      ? { text: `${f.steps.length} real steps. Then he threw me out.`, legit: true, reply: `Good. Small and true. He hates that. Next: ${f.next.toLowerCase()}.` }
    : f.damage
      ? { text: `${f.damage} real hits. Then I got distracted.`, legit: true, reply: `Good. Small and true. Next: ${f.next.toLowerCase()}.` }
      : { text: "Nothing yet. I was avoiding it.", legit: true, reply: `That took guts. Now: ${f.next.toLowerCase()}.` };
  const speeches: Answer[] = [
    { text: "I'm in a deep strategic planning phase.", legit: false, reply: "That is a sentence, not a result." },
    { text: "Honestly? Basically done.", legit: false, reply: "I'm standing in front of it. It waved at me." },
    { text: "I work best under pressure anyway.", legit: false, reply: "You have never once worked best under pressure." },
    { text: "First I had to get in the zone.", legit: false, reply: "You decorated the zone." },
    { text: larp ? `Technically, ${larp} IS research.` : "Research. Lots of research.", legit: false, reply: "Beautiful. None of it happened." },
  ];
  const a = pick(speeches, n), b = pick(speeches, n + 2);
  const options = [a, b];
  options.splice(n % 3, 0, honest);
  return { options, source: "rules" };
}

const HONEST = /\b(didn'?t|did not|avoid\w*|wast\w*|procrastinat\w*|scroll\w*|instead|only|honest\w*|nothing|distract\w*|afraid|scared|stuck|larp\w*|pretend\w*|sorry)\b/i;
const VAGUE = /\b(productive|busy|basically|almost|later|motivat\w*|inspir\w*|vibes?|perfect|strategic|research|planning|deserve\w*)\b/i;

/** For players who answer out loud. */
export function judgeLocally(said: string, f: Facts): Verdict {
  const words = said.trim().split(/\s+/).filter(Boolean).length;
  const verdict = (legit: boolean, reply: string): Verdict => ({ legit, reply, source: "rules" });
  if (words < 3) return verdict(false, "That's it? I have to live with this and I get three words?");
  if (!f.won && /\b(finished|completed|all done|it'?s done|everything)\b/i.test(said) && !HONEST.test(said)) return verdict(false, "Finished? I'm looking at it. It waved.");
  const points = (HONEST.test(said) ? 2 : 0) + (/\b(next|first|open|write|send|start|\d+)\b/i.test(said) ? 1 : 0) + (f.damage >= 5 ? 1 : 0) - (VAGUE.test(said) ? 1 : 0);
  return points >= 2
    ? verdict(true, `Okay. That's the truth, and I can work with the truth. Next: ${f.next.toLowerCase()}.`)
    : verdict(false, "Lovely speech. What did you avoid?");
}

/** The morning after, in one line. */
export function morningLocally(f: Facts): Verdict {
  const larp = f.larps[0];
  if (f.won) {
    return {
      legit: true, source: "rules",
      reply: larp ? `You did it. And yes, I know about ${larp}. I forgive you.` : "You did it. No costume, no excuses. Who even are you?",
    };
  }
  return {
    legit: false, source: "rules",
    reply: larp ? `So that's where the evening went: ${larp}. He is wearing the house now.` : `Close. ${f.damage} real hits still count. Tomorrow we finish him.`,
  };
}

const STYLES = ["Midnight", "Deconstructed", "Grandma's Secret", "Emergency", "Deadline", "Forbidden"];
const FORMS = ["Casserole", "Risotto", "Surprise", "Tower", "Soup", "Carpaccio"];

export function dinnerLocally(items: string[]): Dinner {
  const n = items.join("").split("").reduce((a, c) => a + c.charCodeAt(0), 0), stars = 1 + (n % 5);
  const main = items[n % items.length] ?? "Air";
  return {
    dish: `${pick(STYLES, n)} ${main[0].toUpperCase()}${main.slice(1)} ${pick(FORMS, n >> 2)}`, stars, source: "rules",
    reply: [
      "This is not a recipe. It is a cry for help.",
      "I have met this dish before, in a bus station.",
      "It has a beginning, a middle, and a regret.",
      "Bold. I finished the plate and I am angry about it.",
      "Three leftovers walked in. A masterpiece walked out.",
    ][stars - 1],
  };
}
