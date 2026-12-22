"use client";

import type { ChallengeId, ChoreId } from "@/game/content";
import { actionLabel, clockLabel, finished, reflection, stepName, type Game as GameState, type Phase } from "@/game/engine";

export type Hud = {
  phase: Phase; clock: string; time: number; feels: number; done: number; steps: number; step: string; message: string; room: string;
  needs: { id: ChoreId; state: "" | "done" | "missed" }[]; label: string; pulse: number; grabbed: number; presses: number; won: ChallengeId[];
  task: string; ask: GameState["ask"]; mini: ChoreId | null; grassReady: boolean; reflection: ReturnType<typeof reflection>;
};

export function hudOf(g: GameState): Hud {
  return {
    phase: g.phase, clock: clockLabel(g.time), time: g.time, feels: Math.round(g.feels), done: g.done, steps: g.steps, step: finished(g) ? "" : stepName(g),
    message: g.messageFor > 0 ? g.message : "", room: g.roomFor > 0 ? g.room : "",
    needs: g.needs.map((id) => ({ id, state: g.missed.includes(id) ? "missed" : g.choresDone.includes(id) ? "done" : "" })),
    label: actionLabel(g), pulse: g.pulseCooldown, grabbed: g.grab ? g.grab.tier + 1 : 0, presses: g.grab?.presses ?? 0, won: [...g.won],
    task: g.task ? taskText(g) : "", ask: g.ask, mini: g.mini, grassReady: g.grassCooldown <= 0, reflection: reflection(g),
  };
}

function taskText(g: GameState): string {
  const t = g.task!;
  if (t.id === "mow") return `Lawn mowed: ${Math.min(100, Math.round((g.mowedCount / g.mowed.length / 0.72) * 100))}%`;
  if (t.id === "vacuum") return `Dust bunnies left: ${t.bunnies.length}`;
  if (t.id === "dog") return `Paw marks: ${t.stop}/3`;
  return "Trash to the bins";
}
