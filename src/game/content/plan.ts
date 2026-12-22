import type { ChoreId } from "./chores";

/** Tonight's project: what you are really avoiding, cut into small steps. */
export type Plan = {
  project: string;
  steps: string[];
  pings: string[];
  clues: Partial<Record<ChoreId, string>>;
  source: "ai" | "rules";
};

export const STEP_COUNT = 8;
