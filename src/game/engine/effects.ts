/** Words, sparks and sounds that the rules leave behind for the screen. */

import type { Game, Show } from "./state";

export function say(g: Game, message: string, seconds = 3.5) {
  g.message = message;
  g.messageFor = seconds;
}

export function float(g: Game, text: string, good: boolean, x = g.player.x, y = g.player.y - 122) {
  g.floaters.push({ x, y, text, good, age: 0 });
}

export const sound = (g: Game, name: string) => {
  if (name) g.sounds.push(name);
};

export function burst(g: Game, x: number, y: number, n: number, colors: string[], speed = 190, sprite?: string, size = 0) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
    g.particles.push({
      x, y, y0: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, age: 0, life: 0.6 + Math.random() * 0.6,
      size: size || (sprite ? 24 + Math.random() * 18 : 5 + Math.random() * 7), color: colors[i % colors.length], sprite, gravity: 330,
      spin: (Math.random() - 0.5) * 9,
    });
  }
}

/** Plays one of the short effect films at a place on the floor. */
export function show(g: Game, name: Show["name"], x: number, y: number, z: number, size: number, life = 0.6, color = "#FFFFFF", flat = false) {
  g.shows.push({ name, x, y, z, size, life, color, flat, age: 0 });
}

/** Cheap confetti for cheap victories. */
export function confetti(g: Game, x: number, y: number, n = 34) {
  burst(g, x, y, n, ["#E8C547", "#D9682E", "#B3382C", "#8FAE58", "#FAF4E6", "#C98BB9"], 420);
}

export const puff = (g: Game, x: number, y: number, n = 5) => burst(g, x, y, n, ["#fff"], 120, "fx-puff", 58);

export function addFeels(g: Game, amount: number) {
  g.feels = Math.max(0, Math.min(100, g.feels + amount));
}

export function pose(g: Game, name: string, seconds: number) {
  g.player.pose = name;
  g.player.poseFor = seconds;
}

export function bossPose(g: Game, name: string, seconds: number) {
  g.boss.pose = name;
  g.boss.poseFor = seconds;
}

/** The big stamp in the middle of the screen, with a tiny freeze so it lands. */
export function stamp(g: Game, legit: boolean, text: string) {
  g.stamp = { legit, text, age: 0 };
  g.freeze = 0.09;
  g.shake = Math.max(g.shake, legit ? 0.35 : 0.25);
  g.flash = legit ? 1 : -1;
  sound(g, "stamp");
  sound(g, legit ? "say-legit" : "say-larp");
}
