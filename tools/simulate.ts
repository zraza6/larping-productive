/** Plays hundreds of evenings and prints who wins. Run it after every change to the numbers: npm run simulate */
import { hash } from "../src/game/engine";
import { playEvening, type Result, type Style } from "./bots";

const EVENINGS = Number(process.argv[2] ?? 24);
const average = (list: Result[], f: (r: Result) => number) => list.reduce((a, r) => a + f(r), 0) / list.length;
const rows: Record<string, string | number>[] = [];
const started = performance.now();

for (const night of [1, 2, 4]) {
  for (const style of ["honest", "careless", "larper"] as Style[]) {
    const runs = Array.from({ length: EVENINGS }, (_, i) => playEvening({ style, night, seed: hash(`evening-${i}`), mode: night > 1 ? "endless" : "daily" }));
    rows.push({
      night, player: style, wins: `${Math.round(average(runs, (r) => Number(r.win)) * 100)}%`, minutes: (average(runs, (r) => r.seconds) / 60).toFixed(1),
      ends: average(runs, (r) => r.game.time / 60 + 19).toFixed(1), points: Math.round(average(runs, (r) => r.points)), larps: average(runs, (r) => r.larps).toFixed(1),
      caught: average(runs, (r) => r.game.stats.hits).toFixed(1), bonks: average(runs, (r) => r.game.stats.bonked).toFixed(1), calls: average(runs, (r) => r.calls).toFixed(1),
      stuck: Math.max(...runs.map((r) => r.lost)).toFixed(1),
    });
  }
}
console.table(rows);
console.log(`${rows.length * EVENINGS} evenings in ${((performance.now() - started) / 1000).toFixed(1)} s`);
