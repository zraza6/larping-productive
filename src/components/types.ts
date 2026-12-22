import { HEROES, type HeroId, type TaskId } from "@/game/content";
import type { Mode } from "@/game/engine";

export type Run = { mode: Mode; night: number; left: number; total: number; seed: string; task: TaskId; hero: HeroId };

export const freshSeed = () => `n${Math.random()}`;
export const voiceOf = (hero: HeroId) => HEROES.find((h) => h.id === hero)!.voice;
