/** Power cuts, the garbage truck, the cat, the ice cream van, Mom. */

import { EVENTS, type EventId } from "../content";
import { W } from "../world";
import { burst, say, sound } from "./effects";
import { bossPhase, legitLeft, type Game } from "./state";

/** 22:00, every evening. */
const TRUCK_AT = 450;

function startEvent(g: Game, id: EventId) {
  if (id === "cat" && bossPhase(g) === 3) return;
  say(g, EVENTS[id], 5);
  if (id === "power") {
    g.power = 45;
    g.shake = 0.3;
    sound(g, "power");
  }
  if (id === "wifi") {
    g.wifi = 16;
    for (const p of g.pings) burst(g, p.x, p.y, 6, ["#FAF4E6"], 160);
    g.pings = [];
    sound(g, "power");
  }
  if (id === "cat") {
    g.catOnDesk = true;
    sound(g, "meow");
  }
  // The truck and the van would argue about the same piece of street.
  if (id === "van" && !g.truck) g.van = { x: W + 320, stay: 16, served: false };
  if (id === "mom") {
    g.phase = "mom";
    sound(g, "ring");
  }
}

export function runEvents(g: Game, dt: number) {
  // Evenings without a clock get their surprises by real time instead.
  const now = g.mode === "chill" ? g.elapsed * 1.2 : g.time;
  const due = g.events.findIndex((e) => now >= e.at);
  if (due >= 0 && !g.grab && !g.task && !g.duel && !g.trance && bossPhase(g) < 3) {
    startEvent(g, g.events.splice(due, 1)[0].id);
    if (g.phase !== "play") return;
  }
  g.power = Math.max(0, g.power - dt);
  g.wifi = Math.max(0, g.wifi - dt);
  g.quiet = Math.max(0, g.quiet - dt);
  if (g.van) {
    if (g.van.x > 1465 || g.van.stay <= 0) g.van.x -= dt * (g.van.stay <= 0 ? 330 : Math.min(330, 60 + (g.van.x - 1465)));
    if (g.van.x <= 1475) g.van.stay -= dt;
    if (g.van.x < -400) g.van = null;
  }
  if (!g.truckDone && g.time >= TRUCK_AT - 12 && !g.truck) {
    g.truck = { x: W + 400, stay: 3.4 };
    if (legitLeft(g).includes("trash")) say(g, "The garbage truck! RUN!", 5);
    sound(g, "truck");
  }
  if (g.truck) {
    if (g.truck.x > 2240) g.truck.x -= dt * Math.min(300, 60 + (g.truck.x - 2240));
    else if ((g.truck.stay -= dt) <= 0) g.truck.x -= dt * 330;
    if (g.truck.stay <= 0 && !g.truckDone) {
      g.truckDone = true;
      if (legitLeft(g).includes("trash")) {
        g.missed.push("trash");
        if (g.task?.id === "trash") g.task = null;
        say(g, "Too late. The truck is gone.");
        sound(g, "bad");
      }
    }
    if (g.truck.x < -500) g.truck = null;
  }
  traffic(g, dt);
}

/** Neighbours driving home, in both directions. They stop for you, and let you know. */
export function traffic(g: Game, dt: number) {
  if ((g.carIn -= dt) <= 0) {
    // Nobody tailgates you on your way home.
    const dir = g.phase !== "drive" && Math.random() < 0.5 ? 1 : -1, speed = 250 + Math.random() * 130;
    if (!g.cars.some((c) => c.dir === dir && (dir > 0 ? c.x < 300 : c.x > W - 300))) g.cars.push({ x: dir > 0 ? -420 : W + 420, y: dir > 0 ? 1588 : 1478, dir, speed, v: speed, sprite: Math.random() < 0.5 ? "car-taxi" : "car-pickup", honked: false });
    g.carIn = 3.5 + Math.random() * 5;
  }
  const others = [g.player, ...(g.van ? [{ x: g.van.x, y: 1478 }] : []), ...(g.truck ? [{ x: g.truck.x, y: 1478 }] : [])];
  for (const c of g.cars) {
    const ahead = (q: { x: number; y: number }, gap: number) => Math.abs(q.y - c.y) < 62 && (q.x - c.x) * c.dir > 0 && (q.x - c.x) * c.dir < gap, busy = others.some((q) => ahead(q, 290)) || g.cars.some((q) => q !== c && ahead(q, 330));
    c.v += ((busy ? 0 : c.speed) - c.v) * Math.min(1, dt * (busy ? 6 : 1.6));
    if (ahead(g.player, 290) && !c.honked) {
      c.honked = true;
      sound(g, "horn");
    }
    c.x += c.v * c.dir * dt;
  }
  g.cars = g.cars.filter((c) => c.x > -480 && c.x < W + 480);
}
