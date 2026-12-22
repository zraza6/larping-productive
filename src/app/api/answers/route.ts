import { answersLocally, type Answer, type Answers } from "@/game/house-rules";
import { describe, readFacts } from "@/server/facts";
import { FAST, JUDGE, allowed, ask, body, clean } from "@/server/gemini";

const SYSTEM = `In a comedy game, Tomorrow You phones the player and asks: "What did we actually do tonight?"
From the FACTS of their evening, write three answers the player can tap.
Exactly one is LEGIT: honest and specific about what really happened, including avoiding things. Two are LARP: confident, funny, hollow excuses that sound productive, twisting the same facts.
For each, write Tomorrow You's reply: tired, dry, funny, on their side. Tease the behaviour, never the person. The legit reply is warm and names the next real step.
Never write the words "larp" or "legit" in what the player reads.
Answer with JSON only: {"options": [{"text": "at most 9 words", "legit": true or false, "reply": "at most 16 words"}, three in total, in random order]}
Plain English. Nothing cruel, sexual, medical or political.`;

export async function POST(req: Request) {
  const facts = readFacts((await body(req)).facts), local = answersLocally(facts);
  if (!allowed(req, 12)) return Response.json(local);
  const answers = await ask<Answers>([FAST, JUDGE], SYSTEM, `FACTS\n${describe(facts)}`, (raw) => {
    const list = (raw as { options?: unknown } | null)?.options;
    if (!Array.isArray(list)) return null;
    const options = list.slice(0, 3).map((o: Record<string, unknown>): Answer => ({ text: clean(o?.text, 70), legit: o?.legit === true, reply: clean(o?.reply, 130) }));
    // The game only works with one honest way out.
    return options.length === 3 && options.every((o) => o.text && o.reply) && options.filter((o) => o.legit).length === 1 ? { options, source: "ai" } : null;
  });
  return Response.json(answers ?? local);
}