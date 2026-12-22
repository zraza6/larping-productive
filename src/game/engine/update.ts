/** One tick of the evening. */

import { NOTES } from "../content";
import { SOUTH, STAIRS, UP, W, onGrass, roomAt, upstairs } from "../world";
import { runBoss } from "./boss";
import { runDuel } from "./duel";
import { burst, float, puff, say, sound } from "./effects";
import { drive } from "./drive";
import { runEvents, traffic } from "./events";
import { runLures } from "./lures";
import { movePings } from "./messages";
import { BODY, collide, movePet, nearPet, nearest, slip } from "./movement";
import { checkChallenges, runPhone, settle } from "./progress";
import { CLIMB, bossPhase, type Game, type Input } from "./state";
import { runTask } from "./tasks";

/** From half past two to midnight in a little over eight real minutes. */
const MINUTES_PER_SECOND = 1.15;
const GRASS_COOLDOWN = 30;

function fade(g: Game, dt: number) {
  g.shake = Math.max(0, g.shake - dt);
  g.flash -= Math.sign(g.flash) * Math.min(Math.abs(g.flash), dt * 3);
  g.particles = g.particles.filter((q) => (q.age += dt) < q.life);
  for (const q of g.particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += q.gravity * dt;
  }
  g.shows = g.shows.filter((s) => (s.age += dt) < s.life);
  g.floaters = g.floaters.filter((f) => (f.age += dt) < 1.7);
  if (g.stamp && (g.stamp.age += dt) > 1.35) g.stamp = null;
  g.messageFor = Math.max(0, g.messageFor - dt);
  g.roomFor = Math.max(0, g.roomFor - dt);
  g.player.poseFor = Math.max(0, g.player.poseFor - dt);
}

/** Up or down, with a short walk in between. Nothing that flies knows how to use stairs. */
function climb(g: Game, dt: number) {
  const p = g.player;
  if (g.climb <= 0) {
    if (g.trance || g.grab || g.knock || !STAIRS.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < 24)) return;
    g.climb = CLIMB;
    sound(g, "stairs");
  }
  const before = g.climb;
  g.climb = Math.max(0, g.climb - dt);
  if (before <= CLIMB / 2 || g.climb > CLIMB / 2) return;
  const to = STAIRS[Number(!upstairs(p))];
  p.x = to.out.x;
  p.y = to.out.y;
  p.dir = to.heading ? "down" : "side";
  p.facing = 1;
  g.pings = [];
  g.balls = [];
  g.particles = [];
  if (g.task?.id === "dog") Object.assign(g.dog, { x: p.x, y: p.y });
  if (!g.climbed++) say(g, "Upstairs: more rooms, more excuses.", 4);
}

export function update(g: Game, dt: number, input: Input) {
  g.elapsed += dt;
  if (g.freeze > 0) {
    g.freeze -= dt;
    return;
  }
  fade(g, dt);
  // Every endless night feels a little shorter than the one before.
  const clock = g.mode === "chill" ? 0 : dt * MINUTES_PER_SECOND * (1 + Math.min(0.4, (g.night - 1) * 0.08));
  if (g.phase === "mini") {
    g.time += clock * 0.7;
    return settle(g);
  }
  if (g.phase === "drive") {
    g.time += clock * 0.5;
    traffic(g, dt);
    return drive(g, dt, input);
  }
  if (g.phase !== "play") return;
  // The chase is for you. The clock holds its breath.
  g.time += clock * (bossPhase(g) === 3 ? 0.35 : 1);
  g.pulse = Math.max(0, g.pulse - dt);
  g.pulseCooldown = Math.max(0, g.pulseCooldown - dt);
  g.grassCooldown = Math.max(0, g.grassCooldown - dt);
  g.mirrorCooldown = Math.max(0, g.mirrorCooldown - dt);
  g.blocked = Math.max(0, g.blocked - dt);

  const p = g.player, still = !!g.duel || !!g.trance || p.stun > 0 || g.climb > 0;
  p.boost = Math.max(0, p.boost - dt);
  p.stun = Math.max(0, p.stun - dt);
  const len = Math.hypot(input.dx, input.dy), from = { x: p.x, y: p.y };
  p.walking = len > 0.15 && !still;
  if (p.walking) {
    const load = g.grab ? 0.5 : g.task?.id === "mow" ? 0.92 : g.task ? 0.96 : 1, chase = bossPhase(g) === 3 ? 1.12 : 1;
    const v = (276 * load * chase * (p.boost > 0 ? 1.25 : 1) * Math.min(1, len)) / len;
    const ease = 1 - Math.exp(-dt * 16);
    p.vx += (input.dx * v - p.vx) * ease;
    p.vy += (input.dy * v - p.vy) * ease;
    p.step += dt * 9 * (p.boost > 0 ? 1.3 : 1);
    if (Math.abs(input.dx) > Math.abs(input.dy) * 0.8) {
      p.dir = "side";
      p.facing = Math.sign(input.dx);
    } else p.dir = input.dy > 0 ? "down" : "up";
    if ((p.boost > 0 || chase > 1) && Math.random() < dt * 9) burst(g, p.x, p.y, 1, ["#D8C9A8"], 50);
  } else {
    p.step = 0;
    const ease = still ? 1 : 1 - Math.exp(-dt * 20);
    p.vx -= p.vx * ease;
    p.vy -= p.vy * ease;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (g.knock) {
    p.x += g.knock.dx * 430 * dt;
    p.y += g.knock.dy * 430 * dt;
    if ((g.knock.left -= dt) <= 0) g.knock = null;
  }
  runLures(g, dt);
  const b = g.boss, bd = Math.hypot(p.x - b.x, p.y - b.y) || 1;
  if (bossPhase(g) < 3 && bd < 46 && b.drop <= 0) {
    // Slide around him instead of getting stuck on his belly.
    const a = Math.atan2(p.y - b.y, p.x - b.x) + (p.walking ? 0.09 : 0);
    // When he is wandering around, you can simply shove him.
    const mine = bossPhase(g) === 2 ? 0.25 : 1, gap = 46 - bd;
    p.x += (b.x + Math.cos(a) * 46 - p.x) * mine;
    p.y += (b.y + Math.sin(a) * 46 - p.y) * mine;
    if (mine < 1) {
      b.x -= Math.cos(a) * gap * 0.75;
      b.y -= Math.sin(a) * gap * 0.75;
      collide(b, 15);
    }
  }
  collide(p, BODY);
  collide(p, BODY);
  if (p.walking) {
    const dx = input.dx / len, dy = input.dy / len, speed = Math.hypot(p.vx, p.vy) * dt;
    if ((p.x - from.x) * dx + (p.y - from.y) * dy < speed * 0.5) slip(p, dx, dy, Math.max(speed, 1.5));
  }
  p.x = Math.max(24, Math.min(W - 24, p.x));
  p.y = upstairs(p) ? Math.max(UP.y, Math.min(UP.y + UP.h, p.y)) : Math.max(150, Math.min(SOUTH, p.y));
  climb(g, dt);

  const room = roomAt(p.x, p.y);
  if (room && room !== g.room) {
    g.room = room;
    g.roomFor = 1.8;
  }
  runDuel(g, dt);

  // Grass clears your head.
  const lawn = input.act && !p.walking && !still && !g.task && !g.grab && g.feels > 0 && g.grassCooldown <= 0 && onGrass(p.x, p.y);
  g.grass = lawn && !nearest(g) && !nearPet(g, g.dog) ? g.grass + dt / 1.2 : 0;
  if (g.grass >= 1) {
    g.grass = 0;
    g.grassCooldown = GRASS_COOLDOWN;
    g.feels = 0;
    g.stats.grass++;
    burst(g, p.x, p.y - 10, 26, ["#6E8B3A", "#A5B356", "#4F6A2B", "#E8C547"], 280);
    burst(g, p.x, p.y - 30, 5, ["#fff"], 170, "clover");
    puff(g, p.x, p.y - 50, 4);
    float(g, "Clear head", true);
    sound(g, "good");
  }

  const spots: [number, number][] = [[1240, 890], [1460, 700], [1190, 580], [1465, 900], [1345, 585]];
  movePet(g.cat, dt, 70, () => spots[Math.floor(Math.random() * spots.length)]);
  if (g.task?.id !== "dog") movePet(g.dog, dt, 95, () => [540 + Math.random() * 210, 500 + Math.random() * 420]);
  runTask(g, dt);
  if (g.phase !== "play") return;
  runBoss(g, dt);
  if (g.phase !== "play") return;
  runEvents(g, dt);
  if (g.phase !== "play") return;
  for (const [i, n] of NOTES.entries()) {
    if (g.notes[i] || Math.hypot(n.x - p.x, n.y - p.y) >= 46) continue;
    g.notes[i] = true;
    g.stats.bonus += 40;
    sound(g, "good");
    burst(g, n.x, n.y - 20, 8, ["#E8C547", "#FAF4E6"], 180);
    say(g, n.text, 7);
    checkChallenges(g);
  }
  movePings(g, dt);
  runPhone(g, dt);
  settle(g);
}
