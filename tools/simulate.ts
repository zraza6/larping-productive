/** npm run simulate: plays hundreds of evenings and prints how fair the game is. */
import { playEvening, type Style } from "./bots";

const evenings = Number(process.argv[2] ?? 60);
console.log(`${evenings} evenings per row\n`);
console.log("night  style     wins  project  chores  caught  resets  larps  calls  seconds  clock  points  stuck");
for (const night of [1, 3, 5]) {
  for (const style of ["honest", "guesser", "larper"] as Style[]) {
    const runs = Array.from({ length: evenings }, (_, i) => playEvening({ style, seed: i * 7919 + 13, night, debt: night > 1 ? 2 : 0 }));
    const avg = (f: (r: (typeof runs)[number]) => number, digits = 1) => (runs.reduce((a, r) => a + f(r), 0) / runs.length).toFixed(digits);
    console.log([
      String(night).padEnd(5), style.padEnd(8), `${avg((r) => Number(r.win) * 100, 0)}%`.padStart(5), `${avg((r) => r.done * 100, 0)}%`.padStart(7),
      avg((r) => r.chores).padStart(6), avg((r) => r.game.stats.hits).padStart(6), avg((r) => r.game.stats.resets).padStart(6),
      avg((r) => r.game.larps.length).padStart(5), avg((r) => r.calls).padStart(5), avg((r) => r.seconds, 0).padStart(7),
      avg((r) => r.game.time, 0).padStart(5), avg((r) => r.points, 0).padStart(6), avg((r) => r.stuck).padStart(5),
    ].join("  "));
  }
}
