/** The rules of the evening. Pure TypeScript: no React, no canvas, so robots can play it too. */
export * from "./actions";
export { runBoss, strike } from "./boss";
export { PARKED, arrive } from "./drive";
export * from "./duel";
export { say } from "./effects";
export * from "./goal";
export * from "./lures";
export { actionLabel, atBins, nearDesk, nearest, objective, open, stations, type Station } from "./movement";
export { finishChore } from "./progress";
export * from "./score";
export * from "./seed";
export * from "./state";
export { DOG_STOPS, MOW_SHARE } from "./tasks";
export { update } from "./update";
