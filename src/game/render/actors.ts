/** The player, the boss, the pets, and furniture with opinions. */

import { lure, bossPhase, type Game } from "../engine";
import { shadow, sprite, type Art, type Ctx } from "./art";

const FOOT = 0.955;
const TALL = 126;
/** Poses on the action sheet: column and row. */
export const POSES: Record<string, [number, number]> = {
  type0: [0, 0], type1: [1, 0], aim: [2, 0], throw: [3, 0], cheer0: [0, 1], cheer1: [1, 1], pull0: [2, 1], pull1: [3, 1], trance: [0, 2], sprint: [1, 2],
  sleep: [2, 2],
};
const NOTE_COLORS = ["#F2D24B", "#E88BB0", "#8FCB4F", "#F0924A", "#C9A6E4"];

export function heroPose(g: Game): string {
  const p = g.player, beat = Math.floor(g.elapsed * 7) % 2;
  if (g.phase === "send") return `cheer${beat}`;
  if (g.trance) return g.trance.id === "nap" ? "sleep" : "trance";
  if (g.grab || p.pose === "pull" && p.poseFor > 0 || g.lures.some((l) => l.pulling && !p.walking)) return `pull${beat}`;
  if (p.poseFor > 0 && p.pose === "throw") return p.poseFor > 0.36 ? "aim" : "throw";
  if (p.poseFor > 0 && p.pose === "cheer") return `cheer${beat}`;
  if (g.duel) return p.poseFor > 0 && p.pose.startsWith("type") ? p.pose : `type${Math.floor(g.elapsed * 2) % 2}`;
  if (bossPhase(g) === 3 && p.walking && p.dir === "side" && beat) return "sprint";
  return "";
}

export function drawHero(c: Ctx, art: Art, g: Game) {
  const p = g.player, pose = heroPose(g), sheet = pose ? art.act : art.hero;
  const cw = sheet.width / 4, ch = sheet.height / 3, w = (TALL * cw) / ch;
  let col = 0, row = 0, flip = p.dir === "side" && p.facing < 0;
  if (pose) {
    [col, row] = POSES[pose];
    flip = ["aim", "throw", "sprint"].includes(pose) && p.facing < 0;
  } else {
    row = p.dir === "down" ? 0 : p.dir === "side" ? 1 : 2;
    col = p.walking ? [1, 2, 3, 2][Math.floor(p.step) % 4] : 0;
  }
  const dance = g.trance ? Math.sin(g.elapsed * 11) : 0, hop = pose.startsWith("cheer") ? Math.abs(Math.sin(g.elapsed * 11)) * 16 : g.trance ? Math.abs(dance) * 12 : 0;
  shadow(c, p.x, p.y + 2, 24 - hop * 0.5, 9 - hop * 0.2);
  c.save();
  c.translate(p.x + (g.grab || p.stun > 0 ? Math.sin(g.elapsed * 55) * 3.5 : 0), p.y + 5 - hop - (p.walking ? Math.abs(Math.sin(p.step * Math.PI * 0.5)) * 3 : 0));
  c.rotate(dance * 0.14);
  const breathe = p.walking ? 1 : 1 + Math.sin(g.elapsed * 2.4) * 0.01;
  c.scale(flip ? -1 : 1, breathe);
  c.drawImage(sheet, col * cw, row * ch, cw, ch, -w / 2, -TALL * FOOT, w, TALL);
  c.restore();
  if (g.task?.id === "trash") sprite(c, art, "trash", p.x + (p.dir === "side" ? -p.facing * 26 : 26), p.y + 2, 50, { sy: 1 + Math.sin(p.step * 2) * 0.05 });
  if (g.phase === "send") sprite(c, art, "boss-caught", p.x, p.y - 104 - hop, 66, { spin: Math.sin(g.elapsed * 9) * 0.12 });
  if (g.trance) sprite(c, art, "fx-trophy", p.x, p.y - 128 - hop, 58, { spin: Math.sin(g.elapsed * 6) * 0.3 });
  costume(c, g);
}

/** The more larp, the more sticky notes: you turn into a productivity guru in front of everyone. */
function costume(c: Ctx, g: Game) {
  const p = g.player, n = Math.floor(g.feels / 9);
  for (let i = 0; i < n; i++) {
    const a = g.elapsed * 1.7 + (i / n) * Math.PI * 2, back = Math.sin(a) < 0;
    c.save();
    c.translate(p.x + Math.cos(a) * 44, p.y - 58 + Math.sin(a) * 14 + Math.sin(g.elapsed * 3 + i) * 5);
    c.rotate(Math.sin(g.elapsed * 2 + i) * 0.4);
    c.globalAlpha = back ? 0.55 : 1;
    c.fillStyle = NOTE_COLORS[i % 5];
    c.strokeStyle = "#2F2A24";
    c.lineWidth = 2;
    c.fillRect(-8, -8, 16, 16);
    c.strokeRect(-8, -8, 16, 16);
    c.restore();
  }
}

export function bossName(g: Game): string {
  const b = g.boss, phase = bossPhase(g), step = Math.floor(g.elapsed * 6) % 2;
  if (b.drop > 0) return "boss-jump";
  if (phase === 3) return b.caught > 0 || b.poseFor > 0 ? "boss-caught" : b.moving ? `boss-run${Math.floor(g.elapsed * 10) % 2}` : "proj-cry";
  if (b.poseFor > 0) return b.pose === "aim" && b.poseFor < 0.12 ? "boss-throw" : `boss-${b.pose}`;
  if (g.trance) return "boss-laugh";
  if (b.moving) return `boss-walk${step}`;
  if (phase === 2) return g.duel ? "proj-worry" : "proj-angry";
  return g.duel ? "proj-worry" : Math.sin(g.elapsed * 0.7) > 0.2 ? "proj-look" : "proj-smug";
}

export function bossHeight(g: Game): number {
  return bossPhase(g) === 3 ? 74 + g.boss.hp * 6 : 128 + Math.min(16, g.boss.hp) * 7;
}

export function drawBoss(c: Ctx, art: Art, g: Game) {
  if (g.boss.hp <= 0) return;
  const b = g.boss, name = bossName(g), size = bossHeight(g);
  const fall = b.drop > 0 ? Math.pow(b.drop / 1.2, 0.7) * 900 : 0;
  const jumpy = name === "boss-jump" && !fall ? Math.abs(Math.sin(g.elapsed * 12)) * 26 : name === "boss-laugh" ? Math.abs(Math.sin(g.elapsed * 14)) * 9 : 0;
  const beat = Math.sin(g.elapsed * (b.moving ? 12 : 2.3)) * 0.022, squash = b.pose === "hurt" && b.poseFor > 0 ? 0.16 * (b.poseFor / 0.55) : 0;
  const landed = b.drop <= 0 && g.elapsed < 1.6 ? Math.max(0, 1.6 - g.elapsed) * 0.5 : 0;
  shadow(c, b.x, b.y + 4, size * 0.42 * (1 - fall / 1400), 17);
  const mirrored = name.startsWith("boss-run") || name === "boss-throw" ? b.facing < 0 : name === "boss-aim" ? b.facing < 0 : false;
  sprite(c, art, name, b.x, b.y + 10 - fall - jumpy, size, { tall: true, flip: mirrored, sx: 1 - beat + squash + landed, sy: 1 + beat - squash - landed });
}

export function petSprite(c: Ctx, art: Art, kind: "dog" | "cat", p: Game["dog"], t: number, size: number) {
  const name = p.happy > 0 && kind === "dog" ? "dog-sit" : p.moving ? `${kind}${1 + (Math.floor(t * 7) % 2)}` : kind === "dog" ? "dog-sit" : "cat0";
  shadow(c, p.x, p.y, size * 0.36, 7);
  sprite(c, art, name, p.x, p.y + 4, size, { flip: p.facing < 0, sy: 1 + (p.happy > 0 ? Math.abs(Math.sin(t * 9)) * 0.08 : 0) });
}

/** Asleep it breathes. Awake it grows, sways and smiles too much. */
export function drawLure(c: Ctx, art: Art, g: Game, l: Game["lures"][number]) {
  const at = lure(l.id), t = g.elapsed + at.x, up = l.awake > 0.35, k = l.awake;
  const pop = up ? 1 + Math.sin(Math.min(1, (k - 0.35) * 2.4) * Math.PI) * 0.22 : 1;
  const wobble = up ? Math.sin(t * 9) * 0.05 * k : Math.sin(t * 1.8) * 0.018;
  shadow(c, at.bx, at.by, at.size * 0.36, 9);
  sprite(c, art, `${l.id}${up ? 1 : 0}`, at.bx, at.by + 3, at.size * (1 + k * 0.16) * pop, { sx: 1 - wobble, sy: 1 + wobble, spin: up ? Math.sin(t * 4.5) * 0.09 : 0 });
}
