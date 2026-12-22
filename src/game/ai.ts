import type { Plan, TaskId } from "./content";
import {
  answersLocally, dinnerLocally, judgeLocally, morningLocally, planLocally, type Answers, type Dinner, type Facts, type Verdict,
} from "./house-rules";

/** Asks our server; if anything goes wrong, the house rules answer instead. */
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

export const askPlan = (task: TaskId) => post<Plan>("plan", { task }, () => planLocally(task), (p) => p.steps?.length >= 8 && !!p.name);
export const askAnswers = (facts: Facts) => post<Answers>("answers", { facts }, () => answersLocally(facts), (a) => a.options?.length === 3);
let early: { at: number; answers: Promise<Answers> } | null = null;
/** The phone is about to ring: ask now, so the answers are there when it is picked up. */
export function prepareAnswers(facts: Facts) {
  early = { at: Date.now(), answers: askAnswers(facts) };
}
export const answersFor = (facts: Facts) => (early && Date.now() - early.at < 12000 ? early.answers : askAnswers(facts));
export const askJudge = (text: string, facts: Facts) =>
  post<Verdict>("judge", { text, facts }, () => judgeLocally(text, facts), (v) => typeof v.legit === "boolean" && !!v.reply);
export const askMorning = (facts: Facts) => post<Verdict>("morning", { facts }, () => morningLocally(facts), (v) => !!v.reply);
export const askChef = (items: string[]) => post<Dinner>("dinner", { items }, () => dinnerLocally(items), (d) => !!d.dish && d.stars > 0);