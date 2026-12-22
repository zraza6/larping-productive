/** The player, the project and the pets. */
import { finished, type Game } from "../engine";
import { DESK } from "../world";
import { shadow, sprite, type Art, type Ctx } from "./art";

const FOOT = 0.955;
export function hero(c: Ctx, art: Art, g: Game) {
  const p = g.player, cw = art.hero.width / 4, ch = art.hero.height / 3, h = 124, w = (h * cw) / ch;
  const row = p.dir === "down" ? 0 : p.dir === "side" ? 1 : 2;
  const col = p.walking ? [1, 2, 3, 2][Math.floor(p.step) % 4] : 0;
  shadow(c, p.x, p.y + 2, 24, 9);
  c.save();
  c.translate(p.x + (g.grab ? Math.sin(g.elapsed * 55) * 3.5 : 0), p.y + 5 - (p.walking ? Math.abs(Math.sin(p.step * Math.PI * 0.5)) * 3 : 0));
  const breathe = p.walking ? 1 : 1 + Math.sin(g.elapsed * 2.4) * 0.008;
  c.scale(p.dir === "side" && p.facing < 0 ? -1 : 1, breathe);
  c.drawImage(art.hero, col * cw, row * ch, cw, ch, -w / 2, -h * FOOT, w, h);
  c.restore();
  if (g.task?.id === "trash") sprite(c, art, "trash", p.x + (p.dir === "side" ? -p.facing * 26 : 26), p.y + 2, 50, false, 1, 1 + Math.sin(p.step * 2) * 0.05);
}

export function project(c: Ctx, art: Art, g: Game) {
  if (finished(g)) return;
  const left = g.steps - g.done, share = left / g.steps;
  const mood = g.working ? (share < 0.35 ? "cry" : "worry") : left <= 1 ? "tiny" : g.ignored > 38 ? "angry" : Math.sin(g.elapsed * 0.7) > 0.2 ? "look" : "smug";
  const height = 96 + Math.min(12, left) * 11 + (mood === "angry" ? 14 : 0);
  const beat = Math.sin(g.elapsed * (g.working ? 9 : 2.2)) * (g.working ? 0.025 : 0.018);
  const x = DESK.x + (g.working ? Math.sin(g.elapsed * 38) * 1.6 : 0);
  shadow(c, DESK.x, DESK.y + 4, height * 0.4, 16);
  sprite(c, art, `proj-${mood}`, x, DESK.y + 10, height, false, 1 - beat, 1 + beat, true);
}

export function petSprite(c: Ctx, art: Art, kind: "dog" | "cat", p: Game["dog"], t: number, size: number) {
  const name = p.happy > 0 && kind === "dog" ? "dog-sit" : p.moving ? `${kind}${1 + (Math.floor(t * 7) % 2)}` : kind === "dog" ? "dog-sit" : "cat0";
  shadow(c, p.x, p.y, size * 0.36, 7);
  sprite(c, art, name, p.x, p.y + 4, size, p.facing < 0, 1, 1 + (p.happy > 0 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0));
}
