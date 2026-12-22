/** Power cuts, the garbage truck, the cat, the ice cream van, Mom. */

import { EVENTS, type EventId } from "../content";
import { W } from "../world";
import { burst, say, sound } from "./effects";
import { bossPhase, legitLeft, type Game } from "./state";

const TRUCK_AT = 180;

function startEvent(g: Game, id: EventId) {
  if (id === "cat" && bossPhase(g) === 3) return;
  say(g, EVENTS[id], 5);
  if (id === "power") {
    g.power = 30;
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
  if (id === "van" && !g.truck) g.van = { x: -320, stay: 16, served: false };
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
    if (g.van.x < 1465 || g.van.stay <= 0) g.van.x += dt * (g.van.stay <= 0 ? 330 : Math.min(330, 60 + (1465 - g.van.x)));
    if (g.van.x >= 1455) g.van.stay -= dt;
    if (g.van.x > W + 400) g.van = null;
  }
  if (!g.truckDone && g.time >= TRUCK_AT - 12 && !g.truck) {
    g.truck = { x: -400, stay: 3.4 };
    if (legitLeft(g).includes("trash")) say(g, "The garbage truck! RUN!", 5);
    sound(g, "truck");
  }
  if (g.truck) {
    if (g.truck.x < 2240) g.truck.x += dt * Math.min(300, 60 + (2240 - g.truck.x));
    else if ((g.truck.stay -= dt) <= 0) g.truck.x += dt * 330;
    if (g.truck.stay <= 0 && !g.truckDone) {
      g.truckDone = true;
      if (legitLeft(g).includes("trash")) {
        g.missed.push("trash");
        if (g.task?.id === "trash") g.task = null;
        say(g, "Too late. The truck is gone.");
        sound(g, "bad");
      }
    }
    if (g.truck.x > W + 500) g.truck = null;
  }
  if ((g.carIn -= dt) <= 0) {
    g.cars.push({ x: -300, speed: 330 + Math.random() * 160, sprite: Math.random() < 0.5 ? "car-taxi" : "car-pickup" });
    g.carIn = 9 + Math.random() * 12;
  }
  for (const c of g.cars) c.x += c.speed * dt;
  g.cars = g.cars.filter((c) => c.x < W + 400);
}
