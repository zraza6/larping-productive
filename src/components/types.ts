"use client";

import { HEROES, type HeroId } from "@/game/content";
import type { Mode } from "@/game/engine";

export type Run = { mode: Mode; night: number; debt: number; total: number; seed: string; task: string; hero: HeroId };
export const freshSeed = () => `n${Math.random()}`;
export const voiceOf = (hero: HeroId) => HEROES.find((h) => h.id === hero)!.voice;
