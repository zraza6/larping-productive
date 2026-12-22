/** Power cuts, the garbage truck, the cat, Mom. */
import { EVENTS, type EventId } from "../content";
import { W } from "../world";
import { burst, say, sound } from "./effects";
import { finished, needsLeft, type Game } from "./state";

const TRUCK_AT = 180;

function startEvent(g: Game, id: EventId) {
  if (id === "cat" && finished(g)) return;
  say(g, EVENTS[id], 7);
  if (id === "power") {
    g.power = 34;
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
    sound(g, "mom");
  }
}

export function runEvents(g: Game, dt: number) {
  const due = g.events.findIndex((e) => g.time >= e.at);
  if (due >= 0 && !g.grab && !g.task && !g.working) {
    startEvent(g, g.events.splice(due, 1)[0].id);
    if (g.phase !== "play") return;
  }
  // Chill evenings have no clock, so events come with real time instead.
  if (g.mode === "chill" && g.events.length && g.elapsed > (4 - g.events.length) * 60) g.events[0].at = 0;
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
    if (needsLeft(g).includes("trash")) say(g, "That is the garbage truck. RUN.", 6);
    sound(g, "truck");
  }
  if (g.truck) {
    if (g.truck.x < 2240) g.truck.x += dt * Math.min(300, 60 + (2240 - g.truck.x));
    else if ((g.truck.stay -= dt) <= 0) g.truck.x += dt * 330;
    if (g.truck.stay <= 0 && !g.truckDone) {
      g.truckDone = true;
      if (needsLeft(g).includes("trash")) {
        g.missed.push("trash");
        if (g.task?.id === "trash") g.task = null;
        say(g, "The truck is gone. The trash is not. It will be here tomorrow too.", 7);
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
