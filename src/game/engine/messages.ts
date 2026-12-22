/** The flying interruptions: how they appear, chase and grab. */

import { PINGS, PING_TEXT } from "../content";
import { addFeels, burst, float, pose, sound } from "./effects";
import { atWork } from "./movement";
import { EVENING_MINUTES, bossPhase, type Game } from "./state";

function spawnPing(g: Game) {
  const late = Math.min(1, g.time / EVENING_MINUTES), n = g.night - 1;
  // The worse things get, the more serious the messages become.
  const urgent = 0.05 + late * 0.12 + n * 0.02 + (g.feels > 70 ? 0.05 : 0), alert = 0.16 + late * 0.14 + n * 0.02, r = g.rand();
  const tier = r < urgent ? 3 : r < urgent + alert ? 2 : r < urgent + alert + 0.34 ? 1 : 0;
  const a = g.rand() * Math.PI * 2, d = 560, own = g.plan.pings;
  const texts = own.length && g.rand() < 0.45 ? own : PING_TEXT[tier];
  g.pings.push({
    x: g.player.x + Math.cos(a) * d, y: g.player.y + Math.sin(a) * d * 0.75, vx: 0, vy: 0, tier,
    text: texts[Math.floor(g.rand() * texts.length)], age: 0, warn: tier === 3 ? 2 : 0,
  });
  if (tier >= 2) sound(g, tier === 3 ? "alarm" : "ping");
}

export function movePings(g: Game, dt: number) {
  const p = g.player;
  if (atWork(g) && !g.grab) {
    // They wait outside. You get a moment after you leave the desk, too.
    for (const q of g.pings) burst(g, q.x, q.y, 5, [PINGS[q.tier].color], 110);
    g.pings = [];
    g.spawnIn = Math.max(g.spawnIn, 3.5);
    return;
  }
  if (g.wifi <= 0 && g.quiet <= 0 && !g.trance && (g.spawnIn -= dt) <= 0) {
    if (g.pings.length < Math.min(5, 1 + g.night)) spawnPing(g);
    const pace = g.mode === "chill" ? 9 : Math.max(3.4, 8 - g.night * 0.5 - (g.time / EVENING_MINUTES) * 1.8) * (bossPhase(g) === 2 ? 1.3 : 1);
    g.spawnIn = pace * (0.75 + g.rand() * 0.5);
  }
  for (const q of g.pings) {
    const kind = PINGS[q.tier];
    q.age += dt;
    if (q.warn > 0) {
      q.warn -= dt;
      continue;
    }
    const dx = p.x - q.x, dy = p.y - 50 - q.y, d = Math.hypot(dx, dy) || 1;
    const speed = kind.speed * (1 + Math.min(0.4, (g.night - 1) * 0.06)), sway = Math.sin(q.age * 3 + q.tier) * (0.55 - q.tier * 0.13);
    const steer = Math.min(1, dt * (q.tier === 3 ? 1.7 : 2.6));
    q.vx += ((dx / d - (dy / d) * sway) * speed - q.vx) * steer;
    q.vy += ((dy / d + (dx / d) * sway) * speed - q.vy) * steer;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (q.age > kind.life) burst(g, q.x, q.y, 6, [kind.color], 120);
    else if (!g.grab && !g.trance && d < 18 + kind.size * 0.26) {
      q.age = 99;
      g.grab = { tier: q.tier, presses: 0, left: kind.hold, text: q.text };
      g.shake = 0.1 + q.tier * 0.1;
      sound(g, "hit");
    }
  }
  g.pings = g.pings.filter((q) => q.age <= PINGS[q.tier].life);
  if (!g.grab) return;
  pose(g, "pull", 0.12);
  if ((g.grab.left -= dt) > 0) return;
  const kind = PINGS[g.grab.tier];
  if (g.grab.tier === 3) g.stats.urgentHits++;
  g.stats.hits++;
  g.vibes += 100 * (g.grab.tier + 1);
  if (g.mode !== "chill") g.time += kind.minutes;
  addFeels(g, kind.feels);
  float(g, `-${kind.minutes} min`, false);
  burst(g, p.x, p.y - 60, 10, [kind.color, "#2F2A24"], 200);
  sound(g, "bad");
  g.grab = null;
}
