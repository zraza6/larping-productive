/** Words, sparks and sounds that the rules leave behind for the screen. */
import type { Game } from "./state";

export function say(g: Game, message: string, seconds = 5) {
  g.message = message;
  g.messageFor = seconds;
}

export function float(g: Game, text: string, good: boolean, x = g.player.x, y = g.player.y - 118) {
  g.floaters.push({ x, y, text, good, age: 0 });
}

export const sound = (g: Game, name: string) => g.sounds.push(name);

export function burst(g: Game, x: number, y: number, n: number, colors: string[], speed = 190, sprite?: string) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, age: 0, life: 0.6 + Math.random() * 0.6,
      size: sprite ? 26 + Math.random() * 16 : 5 + Math.random() * 7, color: colors[i % colors.length], sprite, gravity: 330,
    });
  }
}

export function addFeels(g: Game, amount: number) {
  g.feels = Math.max(0, Math.min(100, g.feels + amount));
}
