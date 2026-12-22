import { morningLocally, type Verdict } from "@/game/house-rules";
import { describe, readFacts } from "@/server/facts";
import { FAST, JUDGE, allowed, ask, body, clean } from "@/server/gemini";

const SYSTEM = `You are Tomorrow You, the player on the morning after a comedy game about avoiding one important task. Tired, dry, funny, on their side.
From the FACTS, say one or two short sentences to them, at most 24 words. Name one specific thing they did tonight. If they finished, be moved and a little suspicious. If not, tease what they did instead and leave them a bit of hope.
Never insult the person's worth, looks or intelligence. Plain English, no emoji. Answer with JSON only: {"reply": "..."}`;

export async function POST(req: Request) {
  const facts = readFacts((await body(req)).facts), local = morningLocally(facts);
  if (!allowed(req, 12)) return Response.json(local);
  const said = await ask<Verdict>([JUDGE, FAST], SYSTEM, `FACTS\n${describe(facts)}`, (raw) => {
    const reply = clean((raw as Record<string, unknown> | null)?.reply, 200);
    return reply ? { legit: facts.won, reply, source: "ai" } : null;
  });
  return Response.json(said ?? local);
}