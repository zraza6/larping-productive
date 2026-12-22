/** Coming home: the car is yours until it stands in the garage. */

import { BLOCKS, W } from "../world";
import { say, sound } from "./effects";
import type { Game, Input } from "./state";

export const PARKED = { x: 2428, y: 850, a: -Math.PI / 2 };
/** Everything a car can bump into, except the place where it belongs. */
const SOLID = BLOCKS.filter(([x1, y1]) => !(x1 === 2362 && y1 === 725));
const SLIDE = 0.8;

export function arrive(g: Game) {
  Object.assign(g.car, PARKED, { v: 0, parking: 0 });
  Object.assign(g.player, { x: 2330, y: 830, dir: "side", facing: -1, vx: 0, vy: 0, walking: false });
  g.phase = "play";
  // The evening starts when you step out: this is when he lands.
  g.elapsed = 0;
  g.room = "";
  sound(g, "car-door");
  say(g, "Home. Somebody was waiting for you.", 4);
}

export function drive(g: Game, dt: number, input: Input) {
  const c = g.car;
  if (c.parking > 0) {
    const k = Math.min(1, dt * 5);
    c.x += (PARKED.x - c.x) * k;
    c.y += (PARKED.y - c.y) * k;
    c.a += Math.atan2(Math.sin(PARKED.a - c.a), Math.cos(PARKED.a - c.a)) * k;
    c.v = 0;
    if ((c.parking -= dt) <= 0) arrive(g);
    return;
  }
  const gas = Math.max(-1, Math.min(1, -input.dy)), steer = Math.max(-1, Math.min(1, input.dx));
  c.v += gas * (gas * c.v < 0 ? 560 : 260) * dt;
  c.v -= c.v * (gas ? 0.3 : 0.8) * dt;
  c.v = Math.max(-120, Math.min(330, c.v));
  c.a += steer * Math.max(-1, Math.min(1, c.v / 120)) * 1.8 * dt;
  c.x += Math.cos(c.a) * c.v * dt;
  c.y += Math.sin(c.a) * c.v * dt;
  let bumped = false;
  for (const along of [48, 0, -48]) for (const [x1, y1, x2, y2] of SOLID) {
    const px = c.x + Math.cos(c.a) * along, py = c.y + Math.sin(c.a) * along, nx = Math.max(x1, Math.min(px, x2)), ny = Math.max(y1, Math.min(py, y2)), dx = px - nx, dy = py - ny, d = Math.hypot(dx, dy);
    if (d >= 34 || d === 0) continue;
    c.x += (dx / d) * (34 - d);
    c.y += (dy / d) * (34 - d);
    bumped = true;
  }
  if (bumped) {
    if (Math.abs(c.v) > 110) {
      sound(g, "hit");
      g.shake = 0.25;
    }
    c.v *= 0.72;
  }
  c.x = Math.max(-120, Math.min(W - 40, c.x));
  c.y = Math.max(200, Math.min(1690, c.y));
  Object.assign(g.player, { x: c.x, y: c.y });
  if (Math.abs(c.x - PARKED.x) < 105 && c.y < 960 && c.y > 700) {
    c.parking = SLIDE;
    sound(g, "car-brake");
  }
}
