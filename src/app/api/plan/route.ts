import { STEP_COUNT, task, type Plan } from "@/game/content";
import { planLocally } from "@/game/house-rules";
import { taskId } from "@/server/facts";
import { FAST, JUDGE, allowed, ask, body, clean } from "@/server/gemini";

const SYSTEM = `You prepare one evening of a comedy game about "productive procrastination": the thing the player avoids is a boss monster.
Answer with JSON only: {"steps": [exactly ${STEP_COUNT} strings], "pings": [6 strings]}
steps: a real, useful way to do THIS task. Each step takes two to ten minutes, starts with a verb, is concrete, at most 6 words. The first is absurdly small and physical. The last one sends, submits or finishes it. Vary them: do not repeat the obvious example.
pings: funny phone notifications that would tempt someone away from THIS task, at most 4 words each, no emoji.
Plain English, warm dry humour. Nothing cruel, sexual, medical or political.`;

const lines = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.map((s) => clean(s, max)).filter(Boolean).slice(0, n) : []);

export async function POST(req: Request) {
  const id = taskId((await body(req)).task), local = planLocally(id);
  if (!allowed(req, 6)) return Response.json(local);
  const plan = await ask<Plan>([FAST, JUDGE], SYSTEM, `The task: ${task(id).asks}.\nExample of the tone and size of steps: ${local.steps.slice(0, 3).join("; ")}.`, (raw) => {
    const r = raw as Record<string, unknown> | null, steps = lines(r?.steps, STEP_COUNT, 48);
    return r && steps.length === STEP_COUNT ? { ...local, steps, pings: lines(r.pings, 6, 26), source: "ai" } : null;
  });
  return Response.json(plan ?? local);
}