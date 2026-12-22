/** Path finding over the collision map: the boss, the green trail, the tests and the robots all use it. */
import { ALL_H, BLOCKS, SOUTH, STAIRS, UP, W, upstairs } from "./world";

const STEP = 20;
const COLS = Math.floor(W / STEP), ROWS = Math.floor(ALL_H / STEP);
const RADIUS = 14;

const free = new Uint8Array(COLS * ROWS);
for (let j = 0; j < ROWS; j++) {
  for (let i = 0; i < COLS; i++) {
    const x = (i + 0.5) * STEP, y = (j + 0.5) * STEP;
    const hit = BLOCKS.some(([x1, y1, x2, y2]) => Math.hypot(x - Math.max(x1, Math.min(x, x2)), y - Math.max(y1, Math.min(y, y2))) < RADIUS);
    const inside = upstairs({ y }) ? x > UP.x && x < UP.x + UP.w && y > UP.y && y < UP.y + UP.h : x > 24 && y > 150 && x < W - 24 && y < SOUTH;
    free[j * COLS + i] = !hit && inside ? 1 : 0;
  }
}

const cell = (x: number, y: number) => {
  const i = Math.min(COLS - 1, Math.max(0, Math.floor(x / STEP))), j = Math.min(ROWS - 1, Math.max(0, Math.floor(y / STEP)));
  return j * COLS + i;
};

/** The two ends of the stairs are neighbours. */
const [FOOT, TOP] = STAIRS.map((s) => cell(s.x, s.y));

/** Steps from every reachable cell to the target. Following smaller numbers leads there. */
export function distancesTo(x: number, y: number, reach = 60): Int32Array {
  const dist = new Int32Array(COLS * ROWS).fill(-1), queue: number[] = [];
  for (let k = 0; k < free.length; k++) {
    const cx = ((k % COLS) + 0.5) * STEP, cy = (Math.floor(k / COLS) + 0.5) * STEP;
    if (free[k] && Math.hypot(cx - x, cy - y) < reach) {
      dist[k] = 0;
      queue.push(k);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], i = k % COLS;
    for (const n of [i > 0 ? k - 1 : -1, i < COLS - 1 ? k + 1 : -1, k - COLS, k + COLS, k === FOOT ? TOP : k === TOP ? FOOT : -1]) {
      if (n < 0 || n >= free.length || !free[n] || dist[n] >= 0) continue;
      dist[n] = dist[k] + 1;
      queue.push(n);
    }
  }
  return dist;
}

export const steps = (dist: Int32Array, x: number, y: number) => dist[cell(x, y)];

const cache = new Map<string, Int32Array>();
/** The same, remembered, and as close as the furniture allows. */
export function mapTo(x: number, y: number): Int32Array {
  const key = `${Math.round(x / STEP)}:${Math.round(y / STEP)}`;
  let found = cache.get(key);
  if (!found) {
    for (const reach of [18, 30, 44, 60, 80, 110]) {
      found = distancesTo(x, y, reach);
      if (steps(found, 1465, 890) >= 0) break;
    }
    if (cache.size > 300) cache.clear();
    cache.set(key, found!);
  }
  return found!;
}

/** Direction to walk from (x, y) towards the target of `dist`. */
export function direction(dist: Int32Array, x: number, y: number): { dx: number; dy: number } {
  const i = Math.floor(x / STEP), j = Math.floor(y / STEP), here = steps(dist, x, y);
  if (here === 0) return { dx: 0, dy: 0 };
  let best = here < 0 ? Infinity : here, to = { x, y };
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= COLS || b >= ROWS) continue;
      // Diagonals only when both corners are open, so nobody gets stuck on a table.
      if (di && dj && !(free[j * COLS + a] && free[b * COLS + i])) continue;
      const d = dist[b * COLS + a];
      if (d >= 0 && d < best) {
        best = d;
        to = { x: (a + 0.5) * STEP, y: (b + 0.5) * STEP };
      }
    }
  }
  const len = Math.hypot(to.x - x, to.y - y);
  return len < 1 ? { dx: 0, dy: 0 } : { dx: (to.x - x) / len, dy: (to.y - y) / len };
}

/** The first stretch of the way there, for the footprints on the floor. */
export function trail(dist: Int32Array, x: number, y: number, length = 34): { x: number; y: number; a: number }[] {
  const out: { x: number; y: number; a: number }[] = [];
  let px = x, py = y;
  for (let n = 0; n < length; n++) {
    const { dx, dy } = direction(dist, px, py);
    if (!dx && !dy) break;
    px += dx * STEP;
    py += dy * STEP;
    if (n > 1 && n % 3 === 0) out.push({ x: px, y: py, a: Math.atan2(dy, dx) });
  }
  return out;
}
