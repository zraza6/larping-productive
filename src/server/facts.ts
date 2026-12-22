/** Reads what the browser says happened tonight, and trusts none of it blindly. */
import { TASKS, type TaskId } from "@/game/content";
import type { Facts } from "@/game/house-rules";
import { clean } from "./gemini";

const list = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.map((s) => clean(s, max)).filter(Boolean).slice(-n) : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(99, Math.round(v))) : 0);
export const taskId = (v: unknown): TaskId => TASKS.find((t) => t.id === v)?.id ?? "project";

export function readFacts(raw: unknown): Facts {
  const f = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    task: taskId(f.task), won: f.won === true, damage: num(f.damage), steps: list(f.steps, 8, 60), chores: list(f.chores, 6, 40),
    larps: list(f.larps, 10, 50), hits: num(f.hits), away: num(f.away), thrown: num(f.thrown), next: clean(f.next, 70) || "Open the file",
  };
}

export const describe = (f: Facts) => `What they are avoiding: ${TASKS.find((t) => t.id === f.task)!.asks}.
Finished it tonight: ${f.won ? "yes" : "no"}. Real hits on it: ${f.damage}.
Real steps done: ${f.steps.join(", ") || "none"}.
Chores that truly mattered and got done: ${f.chores.join(", ") || "none"}.
Fake work that lured them in: ${f.larps.join(", ") || "none"}.
Phone messages that caught them: ${f.hits}. Times they really left the browser tab: ${f.away}.
Times the monster threw them away from the desk while they were working: ${f.thrown}.
Next real step: ${f.next}.`;
