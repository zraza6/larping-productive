/** Green for legit, red for larp. Everything that tells you what is what, drawn over the night. */

import { PINGS } from "../content";
import { DOG_STOPS, PULL, actionLabel, bossPhase, lure, nearDesk, nearest, objective, stations, type Dir, type Game } from "../engine";
import { mapTo, trail } from "../path";
import { BINS, toward, upstairs } from "../world";
import { CREAM, GREEN, INK, RED, calm, shadow, shout, sprite, tag, type Art, type Cam, type Ctx, type View } from "./art";

export function ring(c: Ctx, x: number, y: number, t: number, color: string, r = 44) {
  c.strokeStyle = color;
  const k = (t * 0.9) % 1;
  for (const [size, a, w] of [[r, 1, 6], [r + k * 40, 1 - k, 5]]) {
    c.globalAlpha = a;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(x, y, size, size * 0.55, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Drawn on the floor, under everybody: rings, footprints, red circles and shadows of falling paper. */
export function floorSigns(c: Ctx, g: Game) {
  const p = g.player, goal = objective(g);
  if (goal && !g.duel && !g.trance && g.phase === "play") {
    const marks = trail(mapTo(goal.x, goal.y), p.x, p.y);
    marks.forEach((m, i) => {
      c.save();
      c.translate(m.x, m.y);
      c.rotate(m.a);
      c.globalAlpha = Math.max(0.25, 1 - i * 0.06) * (0.7 + 0.3 * Math.sin(g.elapsed * 7 - i * 0.9));
      c.scale(1.3, 1.3);
      c.fillStyle = GREEN;
      c.strokeStyle = "rgba(47,42,36,.55)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(13, 0);
      c.lineTo(-8, -12);
      c.lineTo(-3, 0);
      c.lineTo(-8, 12);
      c.closePath();
      c.stroke();
      c.fill();
      c.restore();
    });
  }
  for (const s of stations(g)) if (s.kind === "chore" || s.kind === "helper") ring(c, s.x, s.y, g.elapsed + s.x, GREEN, s.kind === "chore" ? 46 : 30);
  if (g.task?.id === "dog" && DOG_STOPS[g.task.stop]) ring(c, DOG_STOPS[g.task.stop].x, DOG_STOPS[g.task.stop].y, g.elapsed, GREEN, 54);
  if (g.task?.id === "trash") ring(c, BINS.x, BINS.y, g.elapsed, GREEN, 56);
  for (const l of g.lures) {
    if (l.awake <= 0.02) continue;
    const at = lure(l.id), r = PULL * l.awake;
    const grad = c.createRadialGradient(at.x, at.y, r * 0.2, at.x, at.y, r);
    grad.addColorStop(0, "rgba(229,80,60,.42)");
    grad.addColorStop(1, "rgba(229,80,60,.05)");
    c.save();
    c.translate(at.x, at.y);
    c.scale(1, 0.72);
    c.translate(-at.x, -at.y);
    c.fillStyle = grad;
    c.beginPath();
    c.arc(at.x, at.y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = RED;
    c.lineWidth = 5;
    c.setLineDash([18, 14]);
    c.lineDashOffset = g.elapsed * 60;
    c.stroke();
    c.setLineDash([]);
    // Hypnotic rings, closing in.
    for (let i = 0; i < 3; i++) {
      const k = 1 - ((g.elapsed * 0.7 + i / 3) % 1);
      c.globalAlpha = (1 - k) * 0.7 * l.awake;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(at.x, at.y, r * k, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
  }
  for (const b of g.balls) {
    const k = Math.max(0, Math.min(1, b.age / b.time));
    c.strokeStyle = RED;
    c.lineWidth = 4;
    c.globalAlpha = 0.4 + k * 0.6;
    c.beginPath();
    c.ellipse(b.tx, b.ty, 46, 27, 0, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
    shadow(c, b.tx, b.ty, 44 * k, 25 * k, 0.45);
  }
  if (g.duel || (nearDesk(g) && bossPhase(g) < 3 && g.blocked <= 0)) ring(c, p.x, p.y + 2, g.elapsed, GREEN, 40);
}

/** Beams, badges, bubbles and prompts. */
export function airSigns(c: Ctx, art: Art, g: Game, view: View, px: number, cam: Cam) {
  const p = g.player, near = nearest(g);
  for (const l of g.lures) {
    const at = lure(l.id), awake = l.awake > 0.35;
    if (l.pulling) beam(c, g, at.bx, at.by - at.size * 0.5, p.x, p.y - 60);
    if (awake) {
      sprite(c, art, "fx-mask", at.bx - at.size * 0.62, at.by - at.size * 0.75 + Math.sin(g.elapsed * 6) * 5, 44, { spin: Math.sin(g.elapsed * 5) * 0.2 });
      tag(c, "LARP", at.bx, at.by + 22, RED, CREAM, 17 * px, INK);
      // Never behind the health bar.
      bubble(c, at.says, at.bx, Math.max(at.by - at.size * 1.2 - 14, cam.y + (view.width < 640 ? 175 : 125) * px), 16 * px);
    } else if (l.asleep <= 0) {
      const d = Math.hypot(at.x - p.x, at.y - p.y);
      if (d < 620) {
        c.globalAlpha = Math.min(1, (620 - d) / 200);
        shout(c, "z".repeat(1 + (Math.floor(g.elapsed * 1.5) % 3)), at.bx + at.size * 0.4, at.by - at.size * 0.95 - ((g.elapsed * 12) % 14), 17 * px, RED, CREAM);
        c.globalAlpha = 1;
      }
    } else if (l.asleep > 8) shout(c, "@_@", at.bx, at.by - at.size - 8, 18 * px, CREAM, INK);
  }
  for (const s of stations(g)) {
    if (s.kind === "mirror" && Math.hypot(s.x - p.x, s.y - p.y) > 260) continue;
    const y = s.y - 128 + Math.sin(g.elapsed * 3.4 + s.x) * 7, on = near?.id === s.id && near.kind === s.kind, big = s.kind === "chore" ? 1 : 0.76;
    const r = (on ? 38 : 32) * big;
    c.fillStyle = s.kind === "mirror" ? "#E6D3A8" : GREEN;
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(s.x, y, r, 0, Math.PI * 2);
    c.moveTo(s.x - 9, y + r - 3);
    c.lineTo(s.x, y + r + 14);
    c.lineTo(s.x + 9, y + r - 3);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(s.x, y, r - 7, 0, Math.PI * 2);
    c.fillStyle = CREAM;
    c.fill();
    sprite(c, art, s.icon, s.x, y + r * 0.56, r * 1.2);
    if (s.kind === "chore") {
      sprite(c, art, "fx-yes", s.x + r * 0.85, y - r * 0.3, 32);
      tag(c, "LEGIT", s.x, y + r + 26, "#3A4B2A", CREAM, 14 * px, GREEN);
    }
  }
  const label = actionLabel(g);
  if (label && !g.grab && g.phase === "play") tag(c, view.touch ? label : `E   ${label}`, p.x, p.y + 34, nearDesk(g) ? "#3A4B2A" : INK, CREAM, 17 * px, GREEN);
  if (g.grass > 0) {
    c.strokeStyle = GREEN;
    c.lineWidth = 9;
    c.beginPath();
    c.arc(p.x, p.y - 55, 66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.grass);
    c.stroke();
  }
  if (g.blocked > 0 && bossPhase(g) < 3) sprite(c, art, "fx-no", g.boss.x, g.boss.y - 210 + Math.sin(g.elapsed * 5) * 6, 70);
  if (g.duel) duel(c, g, px, view, cam);
  if (g.grab) grabbed(c, art, g, px);
  if (g.trance) shout(c, `+${g.vibes} VIBES`, p.x, p.y - 190 + Math.sin(g.elapsed * 12) * 5, 34 * px, "#FFE27A", RED);
}

function beam(c: Ctx, g: Game, x1: number, y1: number, x2: number, y2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1);
  c.save();
  c.translate(x1, y1);
  c.rotate(a);
  const grad = c.createLinearGradient(0, 0, len, 0);
  grad.addColorStop(0, "rgba(255,120,90,.75)");
  grad.addColorStop(1, "rgba(229,80,60,.18)");
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(0, -8);
  c.lineTo(len, -40);
  c.lineTo(len, 40);
  c.lineTo(0, 8);
  c.fill();
  c.strokeStyle = "rgba(255,236,200,.9)";
  c.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const k = 1 - ((g.elapsed * 1.6 + i / 5) % 1);
    c.beginPath();
    c.ellipse(len * k, 0, 6, 8 + 30 * k, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}

function bubble(c: Ctx, text: string, x: number, y: number, size: number) {
  tag(c, text, x, y, CREAM, INK, size, RED);
  c.fillStyle = CREAM;
  c.beginPath();
  c.moveTo(x - 7, y + size * 0.82);
  c.lineTo(x, y + size * 1.6);
  c.lineTo(x + 8, y + size * 0.82);
  c.fill();
}

const TURN: Record<Dir, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };

/** The dance of arrows above your head. */
export function duel(c: Ctx, g: Game, px: number, view: View, cam: Cam, place?: { x: number; y: number }) {
  const d = g.duel!, gap = 9 * px, size = Math.min(50, (view.width - 44) / d.keys.length - 9) * px, w = d.keys.length * (size + gap) - gap;
  // The whole line stays on the screen, even on a narrow phone.
  const edge = w / 2 + 20 * px, p = { x: Math.max(cam.x + edge, Math.min(cam.x + cam.w - edge, (place ?? g.player).x)), y: g.player.y }, y = place?.y ?? p.y - 215 * Math.max(0.8, px * 0.9);
  c.fillStyle = "rgba(28,25,21,.82)";
  c.beginPath();
  c.roundRect(p.x - w / 2 - 14 * px, y - 14 * px, w + 28 * px, size + 40 * px, 12 * px);
  c.fill();
  d.keys.forEach((k, i) => {
    const done = i < d.at, now = i === d.at, x = p.x - w / 2 + i * (size + gap) + size / 2, s = size * (now ? 1.14 + Math.sin(g.elapsed * 14) * 0.05 : 1);
    c.save();
    c.translate(x, y + size / 2);
    c.fillStyle = done ? GREEN : now ? "#F6D860" : "#E6D3A8";
    c.strokeStyle = now ? CREAM : INK;
    c.lineWidth = (now ? 5 : 3) * px;
    c.beginPath();
    c.roundRect(-s / 2, -s / 2, s, s, 9 * px);
    c.fill();
    c.stroke();
    c.rotate(TURN[k]);
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(s * 0.3, 0);
    c.lineTo(-s * 0.04, -s * 0.3);
    c.lineTo(-s * 0.04, -s * 0.11);
    c.lineTo(-s * 0.3, -s * 0.11);
    c.lineTo(-s * 0.3, s * 0.11);
    c.lineTo(-s * 0.04, s * 0.11);
    c.lineTo(-s * 0.04, s * 0.3);
    c.fill();
    c.restore();
  });
  const left = Math.max(0, Math.min(1, d.left / d.limit));
  c.fillStyle = "rgba(250,244,230,.25)";
  c.fillRect(p.x - w / 2, y + size + 11 * px, w, 8 * px);
  c.fillStyle = left < 0.35 ? RED : GREEN;
  c.fillRect(p.x - w / 2, y + size + 11 * px, w * left, 8 * px);
  if (g.streak > 0) shout(c, `×${g.streak + 1}`, p.x + w / 2 - 8 * px, y - 24 * px, 34 * px, "#F6D860", INK);
}

function grabbed(c: Ctx, art: Art, g: Game, px: number) {
  const { tier, presses, left } = g.grab!, kind = PINGS[tier], p = g.player;
  sprite(c, art, `ping${tier}${Math.floor(g.elapsed * 12) % 2 ? "a" : "b"}`, p.x + Math.sin(g.elapsed * 30) * 6, p.y - 108 + kind.size * 0.4, kind.size * 1.35);
  c.lineWidth = 11;
  c.strokeStyle = "rgba(47,42,36,.6)";
  c.beginPath();
  c.arc(p.x, p.y - 62, 80, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = kind.color;
  c.beginPath();
  c.arc(p.x, p.y - 62, 80, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left / kind.hold));
  c.stroke();
  for (let i = 0; i < kind.mash; i++) {
    c.fillStyle = i < presses ? GREEN : CREAM;
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(p.x + (i - (kind.mash - 1) / 2) * 28 * px, p.y - 186, 11 * px, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}

/** Arrows at the edge of the screen: where to go, and what is coming at you. */
export function edges(c: Ctx, art: Art, g: Game, view: View, cam: Cam) {
  const point = (wx: number, wy: number, color: string, icon: string, size: number, always = false) => {
    const sx = (wx - cam.x) * cam.zoom, sy = (wy - cam.y) * cam.zoom, inside = sx > 30 && sy > 110 && sx < view.width - 30 && sy < view.height - 60;
    if (inside && !always) return;
    const x = Math.max(48, Math.min(view.width - 48, sx)), y = Math.max(150, Math.min(view.height - 140, sy)), pulse = size + Math.sin(g.elapsed * 6) * 2;
    c.fillStyle = color;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    const a = Math.atan2(sy - y, sx - x);
    if (!inside) {
      c.beginPath();
      c.moveTo(x + Math.cos(a) * (pulse + 18), y + Math.sin(a) * (pulse + 18));
      c.lineTo(x + Math.cos(a + 0.5) * (pulse + 1), y + Math.sin(a + 0.5) * (pulse + 1));
      c.lineTo(x + Math.cos(a - 0.5) * (pulse + 1), y + Math.sin(a - 0.5) * (pulse + 1));
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.beginPath();
    c.arc(x, y, pulse, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    sprite(c, art, icon, x, y + size * 0.7, size * 1.4);
  };
  if (g.phase !== "play" || g.duel || g.trance) return;
  const far = objective(g), goal = far && toward(g.player, far);
  if (goal) point(goal.x, goal.y - 40, GREEN, goal.icon, 26);
  if (g.van && !g.van.served && g.van.stay > 0 && !upstairs(g.player)) point(1465, 1400, CREAM, "car-ice", 23);
  for (const q of g.pings) if (q.warn > 0 && Math.sin(g.elapsed * 22) > -0.3) point(q.x, q.y, RED, "ping3a", 30, true);
}

/** LEGIT! or LARP!, slammed across the screen. */
export function stampOver(c: Ctx, g: Game, view: View) {
  if (g.flash && !calm()) {
    c.fillStyle = g.flash > 0 ? `rgba(143,203,79,${g.flash * 0.22})` : `rgba(229,80,60,${-g.flash * 0.28})`;
    c.fillRect(0, 0, view.width, view.height);
  }
  const s = g.stamp;
  if (!s) return;
  // While you type, the stamp stays out of the way of the arrows.
  const tall = view.height > view.width, side = !!g.duel || g.blocked > 14.5;
  const size = Math.min(150, view.width * 0.17, view.height * 0.23) * (side ? 0.62 : 1), t = s.age, scale = t < 0.12 ? 2.3 - (t / 0.12) * 1.3 : 1 + Math.sin(Math.min(1, (t - 0.12) * 5) * Math.PI) * 0.06;
  const color = s.legit ? "#4F7A2A" : "#B3382C", text = s.legit ? "LEGIT!" : "LARP!";
  c.save();
  c.globalAlpha = Math.min(1, (1.35 - t) * 4);
  c.translate(side && !tall ? Math.max(size * 2.3, view.width * 0.2) : view.width / 2, view.height * (side ? (tall ? 0.64 : view.height < 520 ? 0.64 : 0.5) : tall ? 0.34 : 0.3));
  c.rotate(s.legit ? -0.07 : 0.07);
  c.scale(scale, scale);
  c.font = `900 ${size}px Grandstander, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(text).width + size * 0.5, h = size * 1.18;
  c.fillStyle = CREAM;
  c.strokeStyle = color;
  c.lineWidth = size * 0.085;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, size * 0.12);
  c.fill();
  c.stroke();
  c.fillStyle = color;
  c.fillText(text, 0, size * 0.04);
  tag(c, s.text, 0, h * 0.5 + size * 0.26, INK, CREAM, Math.max(15, size * 0.18), color);
  c.restore();
}
