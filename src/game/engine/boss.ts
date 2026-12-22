/** The thing you avoid. Legit hurts it, larp feeds it, and in the end it is afraid of you. */

import { direction, mapTo } from "../path";
import { spotOf, upstairs } from "../world";
import { bossPose, burst, confetti, float, pose, puff, say, show, sound } from "./effects";
import { RING, checkChallenges } from "./progress";
import { ANGRY_HP, BOSS_HP, CHASE_HP, bossPhase, legitLeft, type Game } from "./state";

const ROAM = [{ x: 1765, y: 500 }, { x: 1900, y: 580 }, { x: 1465, y: 590 }, { x: 1180, y: 580 }, { x: 1465, y: 880 }, { x: 2280, y: 600 }];
const home = (g: Game) => {
  const { x, y } = spotOf(g.plan.task);
  return { x, y };
};
const HIDE = [
  { x: 1465, y: 890 }, { x: 1080, y: 560 }, { x: 2280, y: 620 }, { x: 1700, y: 890 }, { x: 1230, y: 890 }, { x: 1465, y: 1290 }, { x: 2300, y: 1180 },
  { x: 1465, y: 440 }, { x: 1800, y: 575 }, { x: 640, y: 1240 }, { x: 420, y: 820 },
];

/** Sends something flying at the boss. It counts when it lands. */
export function launch(g: Game, x: number, y: number, sprite: string, damage: number, delay = 0) {
  const d = Math.hypot(g.boss.x - x, g.boss.y - y);
  g.flyers.push({ x, y, age: -delay, time: Math.min(1, 0.42 + d / 2600), sprite, damage });
}

/** A real hit: throw paper, tick off real steps. */
export function strike(g: Game, damage: number) {
  pose(g, "throw", 0.5);
  g.player.facing = Math.sign(g.boss.x - g.player.x) || 1;
  for (let i = 0; i < damage; i++) launch(g, g.player.x + g.player.facing * 24, g.player.y - 62, "fx-paper", 1, 0.12 + i * 0.16);
}

/** Enough! He throws you across the room and sits down on your keyboard. */
export function throwOut(g: Game) {
  const b = g.boss, p = g.player, busy = legitLeft(g).length > 0;
  g.duel = null;
  g.rounds = 0;
  g.streak = 0;
  g.blocked = busy ? 16 : 6;
  g.stats.thrown++;
  // The first time, somebody phones about it.
  if (!g.called) g.ring = RING;
  // Through the open side of the study, into the hallway.
  const [ox, oy] = spotOf(g.plan.task).out;
  g.knock = { dx: (ox - p.x) / 215, dy: (oy - p.y) / 215, left: 0.5 };
  p.stun = 0.75;
  pose(g, "pull", 0.75);
  const spot = spotOf(g.plan.task);
  b.x = spot.x;
  b.y = spot.y;
  b.goal = { x: spot.x, y: spot.y };
  bossPose(g, "jump", 0.9);
  puff(g, p.x, p.y - 30, 6);
  show(g, "dust", spot.x, spot.y, 2, 520, 0.8, "#EAD9B8", true);
  show(g, "blast", p.x, p.y, 60, 220, 0.5);
  g.shake = 0.6;
  sound(g, "hit");
  float(g, "OUT!", false, b.x, b.y - 210);
  say(g, busy ? "He threw you out. Do the next thing on your list!" : "He threw you out. Catch your breath.", 4);
}

function land(g: Game, damage: number) {
  const b = g.boss, before = bossPhase(g);
  if (damage > 0) {
    // The last one has to be caught by hand.
    const hurt = Math.min(damage, b.hp - 1);
    b.hp -= hurt;
    g.damage += hurt;
    g.freeze = 0.06;
    g.shake = Math.max(g.shake, 0.3);
    bossPose(g, "hurt", 0.55);
    sound(g, "hit");
    burst(g, b.x, b.y - 90, 12, ["#FAF4E6", "#F2E6C9", "#E8C547"], 300);
    burst(g, b.x, b.y - 90, 1, ["#fff"], 0, "fx-star", 130);
    show(g, "hit", b.x, b.y + 2, 100, 260, 0.5);
    float(g, `-${damage}`, true, b.x, b.y - 210);
    if (upstairs(g.player)) float(g, `He felt that! -${damage}`, true);
  } else {
    b.hp = Math.min(BOSS_HP + 4, b.hp - damage);
    bossPose(g, "eat", 1.5);
    sound(g, "boss-laugh");
    burst(g, b.x, b.y - 90, 8, ["#FFD98A"], 200, "fx-star", 30);
    float(g, `+${-damage}`, false, b.x, b.y - 210);
  }
  const after = bossPhase(g);
  if (after === 2 && before === 1) {
    bossPose(g, "jump", 1.2);
    sound(g, "boss-angry");
    say(g, "He is angry. Dodge the paper!");
    b.goal = ROAM[1];
    b.throwIn = 2.4;
    g.shake = 0.6;
  }
  if (after === 3 && before !== 3) {
    g.duel = null;
    g.balls = [];
    puff(g, b.x, b.y - 60, 9);
    sound(g, "boss-scared");
    say(g, "Look how small he is. CATCH HIM!", 5);
    g.shake = 0.6;
    runAway(g);
  }
  if (after < 3 && before === 3) {
    puff(g, b.x, b.y - 60, 7);
    say(g, "He grew back!");
    b.goal = home(g);
  }
}

function runAway(g: Game) {
  const p = g.player;
  const far = [...HIDE].sort((a, b) => Math.hypot(b.x - p.x, b.y - p.y) - Math.hypot(a.x - p.x, a.y - p.y));
  g.boss.goal = far[Math.floor(Math.random() * 4)];
  g.boss.wait = 2.2 + Math.random();
}

function catchHim(g: Game) {
  const b = g.boss;
  b.hp--;
  g.damage++;
  g.freeze = 0.1;
  g.shake = 0.5;
  sound(g, "hit");
  sound(g, "good");
  confetti(g, b.x, b.y - 50, 16);
  show(g, "blast", b.x, b.y, 50, 240, 0.6);
  show(g, "shock", b.x, b.y, 3, 420, 0.6, "#8FCB4F", true);
  if (b.hp > 0) {
    float(g, b.hp === 2 ? "Got him! Twice more!" : "Almost!", true, b.x, b.y - 120);
    puff(g, b.x, b.y - 40, 7);
    // He slips out of your hands and pops up somewhere else.
    const away = HIDE.filter((h) => Math.hypot(h.x - b.x, h.y - b.y) > 420 && Math.hypot(h.x - b.x, h.y - b.y) < 1150);
    const to = away[Math.floor(Math.random() * away.length)] ?? HIDE[0];
    b.x = to.x;
    b.y = to.y;
    b.caught = 0.9;
    puff(g, b.x, b.y - 40, 7);
    runAway(g);
    return;
  }
  pose(g, "cheer", 9);
  g.player.dir = "down";
  g.wonAt = g.time;
  g.pings = [];
  g.balls = [];
  g.grab = null;
  g.task = null;
  g.phase = "send";
  sound(g, "good");
  checkChallenges(g, true);
}

export function runBoss(g: Game, dt: number) {
  const b = g.boss, p = g.player, phase = bossPhase(g);
  if (b.drop > 0) {
    b.drop -= dt;
    if (b.drop <= 0) {
      g.shake = 0.7;
      sound(g, "boss-land");
      puff(g, b.x, b.y - 10, 9);
      show(g, "dust", b.x, b.y, 2, 620, 0.95, "#EAD9B8", true);
    }
    return;
  }
  b.poseFor = Math.max(0, b.poseFor - dt);
  b.caught = Math.max(0, b.caught - dt);
  const d = Math.hypot(b.goal.x - b.x, b.goal.y - b.y);
  b.moving = d > 26 && b.poseFor <= 0 && b.caught <= 0;
  if (b.moving) {
    const way = direction(mapTo(b.goal.x, b.goal.y), b.x, b.y);
    const speed = phase === 3 ? 212 + Math.min(40, g.night * 8) : 96;
    if (!way.dx && !way.dy) b.goal = { x: b.x, y: b.y };
    b.x += way.dx * speed * dt;
    b.y += way.dy * speed * dt;
    if (Math.abs(way.dx) > 0.2) b.facing = Math.sign(way.dx);
  }
  if (phase === 1 || g.duel || (phase === 2 && g.blocked > 0)) {
    b.goal = home(g);
  } else if (phase === 2) {
    if (!b.moving && (b.wait -= dt) <= 0) {
      b.goal = ROAM[Math.floor(Math.random() * ROAM.length)];
      b.wait = 2.5 + Math.random() * 2;
    }
    const reach = Math.hypot(p.x - b.x, p.y - b.y);
    if (reach < 1050 && !upstairs(p) && !g.trance && (b.throwIn -= dt) <= 0) {
      b.throwIn = Math.max(3, 4.8 - g.night * 0.25) + Math.random();
      b.facing = Math.sign(p.x - b.x) || 1;
      bossPose(g, "aim", 0.45);
      const lead = p.walking ? 90 : 0;
      const spread = Math.random() < 0.5 ? 1 : 0;
      for (let i = 0; i <= spread; i++) {
        g.balls.push({
          x: b.x, y: b.y - 130, tx: p.x + (p.dir === "side" ? p.facing * lead : 0) + i * (Math.random() - 0.5) * 220,
          ty: p.y + (p.dir === "down" ? lead : p.dir === "up" && p.walking ? -lead : 0) + i * (Math.random() - 0.5) * 160, age: -0.35 - i * 0.2, time: 1.6,
        });
      }
    }
  } else {
    if (!b.moving || Math.hypot(p.x - b.goal.x, p.y - b.goal.y) < 190) {
      if ((b.wait -= dt) <= 0 || Math.hypot(p.x - b.x, p.y - b.y) < 170) runAway(g);
    }
    if (b.caught <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 56) return catchHim(g);
  }
  for (const f of g.flyers) {
    f.age += dt;
    if (f.age >= f.time) land(g, f.damage);
  }
  g.flyers = g.flyers.filter((f) => f.age < f.time);
  for (const q of g.balls) {
    q.age += dt;
    if (q.age < q.time) continue;
    burst(g, q.tx, q.ty - 8, 7, ["#FAF4E6", "#E2D9C8"], 170);
    if (Math.hypot(q.tx - p.x, q.ty - p.y) < 42 && p.stun <= 0 && !g.duel) {
      p.stun = 0.55;
      pose(g, "pull", 0.55);
      g.duel = null;
      g.streak = 0;
      g.stats.bonked++;
      if (g.mode !== "chill") g.time += 5;
      g.shake = 0.35;
      show(g, "hit", p.x, p.y + 2, 95, 170, 0.4);
      sound(g, "hit");
      float(g, "BONK  -5 min", false);
    }
  }
  g.balls = g.balls.filter((q) => q.age < q.time);
}

export { ANGRY_HP, CHASE_HP };
