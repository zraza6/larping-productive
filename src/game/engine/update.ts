/** One tick of the evening. */
import { NOTES } from "../content";
import { DESK, H, W, onGrass, roomAt } from "../world";
import { addFeels, burst, float, say, sound } from "./effects";
import { runEvents } from "./events";
import { movePings } from "./messages";
import { collide, movePet, nearDesk, nearPet, nearest } from "./movement";
import { checkChallenges, finishStep, settle } from "./progress";
import { EVENING_MINUTES, finished, type Game, type Input } from "./state";
import { runTask } from "./tasks";

const MINUTES_PER_SECOND = 1.22;
const STEP_SECONDS = 6.4;
const GROW_AFTER = 62;
const GRASS_COOLDOWN = 40;

export function update(g: Game, dt: number, input: Input) {
  g.elapsed += dt;
  g.shake = Math.max(0, g.shake - dt);
  g.particles = g.particles.filter((q) => (q.age += dt) < q.life);
  for (const q of g.particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += q.gravity * dt;
  }
  g.floaters = g.floaters.filter((f) => (f.age += dt) < 2);
  g.messageFor = Math.max(0, g.messageFor - dt);
  g.roomFor = Math.max(0, g.roomFor - dt);
  // Every endless night feels a little shorter than the one before.
  const clock = g.mode === "chill" ? 0 : dt * MINUTES_PER_SECOND * (1 + (g.night - 1) * 0.14);
  if (g.phase === "mini") {
    g.time += clock;
    if (g.mode !== "chill" && g.time >= EVENING_MINUTES) settle(g);
    return;
  }
  if (g.phase !== "play") return;
  g.time += clock;
  g.pulse = Math.max(0, g.pulse - dt);
  g.pulseCooldown = Math.max(0, g.pulseCooldown - dt);
  g.grassCooldown = Math.max(0, g.grassCooldown - dt);

  const p = g.player;
  p.boost = Math.max(0, p.boost - dt);
  const len = Math.hypot(input.dx, input.dy);
  p.walking = len > 0.15;
  if (p.walking) {
    const load = g.grab ? 0.5 : g.task?.id === "mow" ? 0.86 : g.task ? 0.94 : 1;
    const v = (272 * load * (p.boost > 0 ? 1.28 : 1) * Math.min(1, len)) / len;
    p.x += input.dx * v * dt;
    p.y += input.dy * v * dt;
    p.step += dt * 9;
    if (Math.abs(input.dx) > Math.abs(input.dy) * 0.8) {
      p.dir = "side";
      p.facing = Math.sign(input.dx);
    } else p.dir = input.dy > 0 ? "down" : "up";
  } else p.step = 0;
  const dd = Math.hypot(p.x - DESK.x, p.y - DESK.y) || 1;
  if (!finished(g) && dd < 62) {
    p.x = DESK.x + ((p.x - DESK.x) / dd) * 62;
    p.y = DESK.y + ((p.y - DESK.y) / dd) * 62;
  }
  collide(p, 15);
  collide(p, 15);
  p.x = Math.max(24, Math.min(W - 24, p.x));
  p.y = Math.max(150, Math.min(H - 110, p.y));

  const room = roomAt(p.x, p.y);
  if (room && room !== g.room) {
    g.room = room;
    g.roomFor = 2.2;
  }

  // Deep work: slow to start, fast once you are in it.
  g.working = input.act && !p.walking && !g.grab && !g.task && nearDesk(g) && !finished(g) && !g.catOnDesk && g.power <= 0;
  if (g.working) {
    p.dir = "up";
    g.ignored = 0;
    g.flow = Math.min(1, g.flow + dt / 9);
    g.stats.bestFlow = Math.max(g.stats.bestFlow, g.flow);
    g.work += (dt / STEP_SECONDS) * (1 + g.flow) * (g.feels > 70 ? 0.7 : 1);
    addFeels(g, -2.5 * dt);
    if (Math.random() < dt * 5) {
      g.particles.push({
        x: DESK.x + (Math.random() - 0.5) * 120, y: DESK.y - 60 - Math.random() * 80, vx: (Math.random() - 0.5) * 60, vy: -90,
        age: 0, life: 0.9, size: 9, color: Math.random() < 0.5 ? "#FAF4E6" : "#E8C547", gravity: 40,
      });
    }
    if (g.work >= 1) finishStep(g);
  } else {
    g.flow = Math.max(0, g.flow - dt * 0.5);
    if (!finished(g)) g.ignored += clock;
    if (g.ignored > GROW_AFTER && g.grown < 3 && !finished(g)) {
      g.ignored = 0;
      g.grown++;
      g.steps++;
      g.shake = 0.35;
      sound(g, "project");
      say(g, "You avoided it for an hour, so it grew. That is how it works.", 6);
    }
  }

  // Touching grass wipes the larp.
  const canTouch = input.act && !p.walking && !g.task && !g.grab && g.grassCooldown <= 0 && onGrass(p.x, p.y) && !nearest(g) && !nearPet(g, g.dog);
  g.grass = canTouch ? g.grass + dt / 1.5 : 0;
  if (g.grass >= 1) {
    g.grass = 0;
    g.grassCooldown = GRASS_COOLDOWN;
    g.feels = 0;
    g.stats.grass++;
    burst(g, p.x, p.y - 10, 26, ["#6E8B3A", "#A5B356", "#4F6A2B", "#E8C547"], 280);
    burst(g, p.x, p.y - 30, 5, ["#fff"], 170, "clover");
    float(g, "You touched grass. Larp reset.", true);
    sound(g, "good");
  }

  movePet(g.cat, dt, 70, () => ([[1240, 890], [1460, 700], [1190, 880], [1465, 900], [1345, 585]] as [number, number][])[Math.floor(Math.random() * 5)]);
  if (g.task?.id !== "dog") movePet(g.dog, dt, 95, () => [540 + Math.random() * 210, 500 + Math.random() * 420]);
  runTask(g, dt);
  if (g.phase !== "play") return;
  runEvents(g, dt);
  if (g.phase !== "play") return;

  for (const [i, n] of NOTES.entries()) {
    if (g.notes[i] || Math.hypot(n.x - p.x, n.y - p.y) >= 46) continue;
    g.notes[i] = true;
    g.stats.bonus += 40;
    sound(g, "good");
    burst(g, n.x, n.y - 20, 8, ["#E8C547", "#FAF4E6"], 180);
    say(g, `Sticky note: "${n.text}"`, 10);
  }
  movePings(g, dt);
  checkChallenges(g);
  settle(g);
}
