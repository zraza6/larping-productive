import type { ChoreId, Plan } from "./content";
import { judgeDinner, judgeLocally, type Facts, type Review, type Verdict } from "./judge";
import { planLocally } from "./plan";

/** Asks our server; if anything goes wrong, the local rules answer instead. */
async function post<T>(path: string, data: unknown, fallback: () => T, ok: (v: T) => boolean): Promise<T> {
  try {
    const res = await fetch(`/api/${path}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data), signal: AbortSignal.timeout(11000),
    });
    const value = (await res.json()) as T;
    return res.ok && value && ok(value) ? value : fallback();
  } catch {
    return fallback();
  }
}

export const askPlan = (task: string, needs: ChoreId[]) =>
  post<Plan>("plan", { task, needs }, () => planLocally(task), (p) => Array.isArray(p.steps) && p.steps.length >= 8 && !!p.project);

export const askTomorrow = (text: string, facts: Facts, past: string[]) =>
  post<Verdict>("judge", { text, facts, past: past.slice(-6) }, () => judgeLocally(text, facts, past), (v) => typeof v.legit === "boolean" && !!v.reply);

export const askCritic = (items: string[], dish: string) =>
  post<Review>("dinner", { items, dish }, () => judgeDinner(items, dish), (r) => typeof r.stars === "number" && !!r.reply);