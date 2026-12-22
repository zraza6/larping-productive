import { FOODS } from "@/game/content";
import { dinnerLocally, type Dinner } from "@/game/house-rules";
import { FAST, JUDGE, allowed, ask, body, clean } from "@/server/gemini";

const SYSTEM = `A player threw three random fridge items into a pot. Name the dish like an overconfident chef, then review it as the most dramatic food critic alive.
Answer with JSON only: {"dish": "a fancy funny name, at most 5 words", "stars": 1 to 5, "reply": "at most 14 words"}
Judge how well the three items go together, honestly. Tease the dish, never the person. Plain English.`;

export async function POST(req: Request) {
  const raw = (await body(req)).items, items = (Array.isArray(raw) ? raw : []).filter((i): i is string => FOODS.includes(i as string)).slice(0, 3);
  const local = dinnerLocally(items.length ? items : ["egg"]);
  if (!items.length || !allowed(req, 12)) return Response.json(local);
  const dinner = await ask<Dinner>([FAST, JUDGE], SYSTEM, `Items: ${items.join(", ")}`, (answer) => {
    const r = answer as Record<string, unknown> | null, stars = Math.round(Number(r?.stars)), dish = clean(r?.dish, 48), reply = clean(r?.reply, 120);
    return stars >= 1 && stars <= 5 && dish && reply ? { dish, stars, reply, source: "ai" } : null;
  });
  return Response.json(dinner ?? local);
}