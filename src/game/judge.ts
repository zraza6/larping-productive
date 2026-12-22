/** What really happened, so Tomorrow You can catch a lie. */
export type Facts = {
  project: string;
  done: number;
  steps: number;
  larps: string[];
  hits: number;
  finished: boolean;
  nextStep: string;
  chores: string[];
  away: number;
};

export type Verdict = { legit: boolean; reply: string; source: "ai" | "rules" };

const HONEST = /\b(didn'?t|did not|avoid(ed|ing)?|wast(ed|ing)|procrastinat\w*|scroll(ed|ing)|instead|only|honest(ly)?|nothing|distracted|afraid|scared|stuck|larp\w*|pretend\w*|fake\w*)\b/i;
const CONCRETE = /\b(next|first|then|now|open(ed)?|wr(ite|ote)|fix(ed)?|send|sent|ask(ed)?|finish(ed)?|step|minutes?|\d+)\b/i;
const VAGUE = /\b(productive|busy|basically|almost|later|motivat\w*|inspir\w*|vibes?|perfect|tomorrow|ready|research|mood|tired|deserve\w*)\b/i;
const CLAIMS_ALL = /\b(finished|completed|did|done with)\s+(it|everything|all|the whole)\b|\b(it'?s|all|everything('s| is)?)\s+(done|finished)\b/i;

function words(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[\p{L}\d']{3,}/gu) ?? []);
}

export function isRepeat(text: string, past: string[]): boolean {
  const a = words(text);
  if (a.size === 0) return false;
  return past.some((old) => {
    const b = words(old);
    const shared = [...a].filter((w) => b.has(w)).length;
    return shared / (a.size + b.size - shared) > 0.55;
  });
}

/** Local referee, used whenever the AI is missing, slow or out of quota. */
export function judgeLocally(text: string, facts: Facts, past: string[]): Verdict {
  const verdict = (legit: boolean, reply: string): Verdict => ({ legit, reply, source: "rules" });
  const said = text.trim();

  if (said.split(/\s+/).length < 3) return verdict(false, "That's it? I have to live with this and I get three words?");
  if (isRepeat(said, past)) return verdict(false, "You used that one already. I remember, because I'm the one who paid for it.");
  if (!facts.finished && CLAIMS_ALL.test(said)) {
    return verdict(false, `Finished? I'm looking at it. ${facts.done} of ${facts.steps} steps. Try again without the costume.`);
  }

  let points = 0;
  if (HONEST.test(said)) points += 2;
  if (CONCRETE.test(said)) points += 1;
  if (new RegExp(`\\b${facts.done}\\b`).test(said)) points += 1;
  if (facts.larps.some((l) => [...words(l)].some((w) => w.length > 4 && words(said).has(w)))) points += 1;
  if (facts.finished) points += 1;
  if (VAGUE.test(said)) points -= 1;

  if (points >= 2) {
    return facts.finished
      ? verdict(true, "I woke up and it was done. Do you know how rare that is? Thank you.")
      : verdict(true, `Okay. That's the truth, and I can work with the truth. Start with: ${facts.nextStep.toLowerCase()}.`);
  }
  if (facts.larps.length > 0) {
    return verdict(false, `Lovely speech. You left out "${facts.larps[facts.larps.length - 1].toLowerCase()}". What did you avoid?`);
  }
  return verdict(false, "That sounds productive. It doesn't sound like anything happened. What is the next small step?");
}

export type Review = { stars: number; reply: string; source: "ai" | "rules" };

/** The food critic's understudy. */
export function judgeDinner(items: string[], dish: string): Review {
  const text = dish.toLowerCase();
  const used = items.filter((i) => text.includes(i.replace(/s$/, ""))).length;
  const fancy = /\b(flamb\w*|deconstructed|reduction|foam|glazed|crispy|smoked|surprise|la|à|risotto|casserole|tartare|soufflé|souffle|carpaccio)\b/i.test(dish);
  const stars = Math.max(1, Math.min(5, 1 + used + (fancy ? 1 : 0) + (text.split(/\s+/).length >= 5 ? 1 : 0) - (text.length < 6 ? 1 : 0)));
  const reply = [
    "That is not a recipe. That is a cry for help on a plate.",
    "I have seen this dish before, in a bus station, at four in the morning.",
    "It is edible. It has a beginning, a middle, and a regret.",
    "Bold. Unnecessary. I finished the whole plate and I am angry about it.",
    "Three leftovers walked in and a masterpiece walked out. Close the restaurants.",
  ][stars - 1];
  return { stars, reply, source: "rules" };
}