/** What floats in front of your eyes: hands, signs, arrows, and messages that got too close. */

import { PINGS } from "../content";
import { actionLabel, bossPhase, lure, nearDesk, nearest, nightfall, objective, skyTime, stations, type Game } from "../engine";
import { bossHeight, bossName } from "../render/actors";
import { CREAM, GOLD, GREEN, INK, RED, shout, sprite, tag, type Art, type Ctx, type View } from "../render/art";
import { midnight, trance } from "../render/scene";
import { duel, stampOver } from "../render/signs";
import { toward, upstairs } from "../world";
import type { Camera } from "./gl";
import { blocked } from "./house";
import { inOpening, type Look } from "./index";

let sway = { x: 0, y: 0, yaw: 0, raise: 0, bob: 0, push: 0 };
export function resetHands() {
  sway = { x: 0, y: 0, yaw: 0, raise: 0, bob: 0, push: 0 };
}

export function over(c: Ctx, art: Art, hands: HTMLImageElement, g: Game, cam: Camera, look: Look, view: View, dt: number) {
  const { width: vw, height: vh } = view, p = g.player, t = g.elapsed, eyes = look.kind === "eyes" && g.phase !== "send" && g.phase !== "drive" && !inOpening(g), unit = Math.min(vw, vh * 1.5) / 1000;
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  c.clearRect(0, 0, vw, vh);
  const at = (x: number, y: number, z: number) => {
    const q = cam.project(x, y, z);
    return { x: ((q.x + 1) / 2) * vw, y: ((1 - q.y) / 2) * vh, w: q.w, ok: q.w > 30 && Math.abs(q.x) < 1.25 && Math.abs(q.y) < 1.4 };
  };
  /** Signs shrink with distance, but never below what you can read. */
  const near = (w: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, 330 / w));
  const top = look.kind === "top", seen = (x: number, y: number) => top || blocked(cam.eye.x, cam.eye.y, x, y) > 0.97;
  const play = g.phase === "play", busy = !!g.duel || !!g.trance;

  if (play && !g.trance) {
    // Some of the furniture talks.
    for (const l of g.lures) {
      if (upstairs(lure(l.id)) !== upstairs(p)) continue;
      const o = lure(l.id), on = l.awake > 0.35, q = at(o.bx, o.by + 8, o.size * 1.15 + (o.by < 400 || o.by > 780 && o.by < 806 ? 50 : 0));
      if (!q.ok || q.w > 1500 || !seen(o.bx, o.by + 24)) continue;
      const k = near(q.w, 0.7, 1.5);
      if (on) {
        tag(c, o.says, q.x, q.y - 12 * k + Math.sin(t * 3) * 3, CREAM, INK, 19 * k, GOLD);
      } else if (l.asleep <= 0) shout(c, "z".repeat(1 + (Math.floor(t * 1.5) % 3)), q.x, q.y - ((t * 12) % 14), 18 * k, CREAM, INK);
      else if (l.asleep > 8) shout(c, "@_@", q.x, q.y, 20 * k, CREAM, INK);
    }
    const close = nearest(g);
    const next = objective(g);
    if (!busy) for (const s of stations(g)) {
      if (upstairs(s) !== upstairs(p) || !(next && Math.hypot(next.x - s.x, next.y - s.y) < 5) && Math.hypot(s.x - p.x, s.y - p.y) > 190) continue;
      const q = at(s.x, s.y, 138 + Math.sin(t * 3.4 + s.x) * 5), clear = seen(s.x, s.y);
      if (!q.ok || (s.kind === "mirror" && (q.w > 420 || !clear)) || (!clear && s.kind === "helper")) continue;
      const k = near(q.w, 0.5, 1.35) * (s.kind === "chore" ? 1 : 0.78), r = 34 * k * (close?.id === s.id ? 1.15 : 1);
      c.globalAlpha = clear ? 1 : 0.55;
      c.fillStyle = s.kind === "mirror" ? "#E6D3A8" : GREEN;
      c.strokeStyle = INK;
      c.lineWidth = 3.5 * k;
      c.beginPath();
      c.arc(q.x, q.y, r, 0, Math.PI * 2);
      c.moveTo(q.x - 9 * k, q.y + r - 3);
      c.lineTo(q.x, q.y + r + 14 * k);
      c.lineTo(q.x + 9 * k, q.y + r - 3);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(q.x, q.y, r * 0.8, 0, Math.PI * 2);
      c.fillStyle = CREAM;
      c.fill();
      icon(c, art, s.icon, q.x, q.y + r * 0.56, r * 1.2);
      c.globalAlpha = 1;
    }
    for (const q of g.pings) {
      if (q.warn > 0) continue;
      const s = at(q.x, q.y + 50, 44);
      if (s.ok && s.w < 900) tag(c, q.text, s.x, s.y + 12, PINGS[q.tier].color, q.tier < 2 ? INK : CREAM, 15 * near(s.w, 0.7, 1.4));
    }
  }
  const b = g.boss, head = at(b.x, b.y, bossHeight(g) + 26);
  if (b.hp > 0 && b.drop <= 0 && head.ok && !upstairs(p) && !g.duel && !g.trance && seen(b.x, b.y)) {
    tag(c, g.plan.name, head.x, Math.max(vw < 640 ? 170 : 108, head.y), "#7A3B2E", CREAM, 18 * near(head.w, 0.7, 1.2), INK);
    if (g.blocked > 0 && bossPhase(g) < 3) sprite(c, art, "fx-no", head.x, Math.max(200, head.y) - 14, 66);
  }
  for (const f of g.floaters) {
    const q = at(f.x, f.y + 122, 122 + f.age * 44), k = near(Math.max(120, q.w), 0.75, 1.3), mine = Math.hypot(f.x - p.x, f.y + 122 - p.y) < 60;
    if (!mine && !q.ok) continue;
    c.globalAlpha = Math.min(1, (1.7 - f.age) * 2);
    shout(c, f.text, mine ? vw / 2 : q.x, mine ? vh * 0.4 - f.age * 60 : q.y, 25 * k * (f.age < 0.12 ? 1.5 - f.age * 4 : 1), CREAM, f.good ? "#3F6420" : "#8E2A1E");
  }
  c.globalAlpha = 1;

  if (eyes) myHands(c, art, hands, g, look, vw, vh, dt);
  // Where to go, when it is not in front of you.
  const far = (play && !busy) || g.phase === "drive" ? objective(g) : null, goal = far && toward(p, far);
  if (goal) {
    const rel = Math.atan2(Math.sin(Math.atan2(goal.y - p.y, goal.x - p.x) - look.yaw), Math.cos(Math.atan2(goal.y - p.y, goal.x - p.x) - look.yaw)), q = at(goal.x, goal.y, 70);
    if (top) {
      // From above, the arrow sits at the edge of the picture on the side where the thing is.
      const a = Math.atan2((goal.y - p.y) * 0.9, goal.x - p.x), sx = q.ok ? q.x : vw / 2 + Math.cos(a) * 4000, sy = q.ok ? q.y : vh / 2 + Math.sin(a) * 4000, x = Math.max(54, Math.min(vw - 54, sx)), y = Math.max(150, Math.min(vh - 150, sy)), r = 26 + Math.sin(t * 6) * 2;
      if (x !== sx || y !== sy) {
        const to = Math.atan2(sy - y, sx - x);
        c.fillStyle = GREEN;
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x + Math.cos(to) * (r + 19), y + Math.sin(to) * (r + 19));
        c.lineTo(x + Math.cos(to + 0.5) * r, y + Math.sin(to + 0.5) * r);
        c.lineTo(x + Math.cos(to - 0.5) * r, y + Math.sin(to - 0.5) * r);
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        icon(c, art, goal.icon, x, y + 18, 38);
      }
    } else if (!q.ok || Math.abs(rel) > 1) {
      const s = rel > 0 ? 1 : -1, x = vw / 2 + s * (vw / 2 - 58), y = vh * 0.5, r = 28 + Math.sin(t * 6) * 2;
      c.fillStyle = GREEN;
      c.strokeStyle = INK;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + s * (r + 20), y);
      c.lineTo(x + s * (r - 2), y - 19);
      c.lineTo(x + s * (r - 2), y + 19);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      icon(c, art, goal.icon, x, y + 19, 40);
    }
  }
  const label = actionLabel(g);
  if (label && !g.grab && play) tag(c, view.touch ? label : `E   ${label}`, vw / 2, vh * (eyes ? 0.63 : 0.7), nearDesk(g) ? "#3A4B2A" : INK, CREAM, 21, GREEN);
  if (eyes && play && !busy && !g.grab) {
    c.fillStyle = "rgba(250,244,230,.75)";
    c.beginPath();
    c.arc(vw / 2, vh / 2, 2.6, 0, Math.PI * 2);
    c.fill();
  }
  if (g.grass > 0) ring(c, vw / 2, vh * 0.5, 70, GREEN, g.grass, 10);
  if (g.duel) duel(c, g, Math.min(1.25, Math.max(1, vw / 1100)), view, { x: 0, y: 0, w: vw, h: vh, zoom: 1 }, { x: vw / 2, y: vh * (vh > vw ? (eyes ? 0.44 : 0.3) : eyes ? 0.5 : 0.76) });
  if (g.grab) inYourFace(c, g, vw, vh, unit);
  // A warm pull from the side it comes from.
  const pull = g.lures.find((l) => l.pulling);
  if (pull && !g.trance) {
    const o = lure(pull.id), q = at(o.bx, o.by, o.size * 0.5), x = q.w > 10 ? q.x : (Math.sin(Math.atan2(o.by - p.y, o.bx - p.x) - look.yaw) > 0 ? vw : 0), y = q.w > 10 ? q.y : vh / 2;
    c.strokeStyle = "rgba(255,214,130,.4)";
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + i, k = 1 - ((t * 1.3 + i * 0.37) % 1), r1 = Math.max(vw, vh) * (0.25 + k * 0.7);
      c.lineWidth = 2 + k * 5;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      c.lineTo(x + Math.cos(a) * r1 * 0.82, y + Math.sin(a) * r1 * 0.82);
      c.stroke();
    }
  }
  // Paper in the face.
  if (p.stun > 0 && p.stun < 0.72 && g.blocked < 14.5) {
    const k = 1 - p.stun / 0.7;
    c.globalAlpha = 1 - k * k;
    sprite(c, art, "fx-paper", vw / 2 + k * 60, vh * (0.76 + k * 0.7), Math.min(vw, vh) * (0.66 - k * 0.1), { spin: 0.4 + k });
    c.globalAlpha = 1;
  }
  if (g.phase === "send" && eyes) sprite(c, art, bossName(g), vw / 2, vh * 0.5, 200);
  for (const q of g.pings) if (q.warn > 0 && Math.sin(t * 22) > -0.3) {
    const rel = Math.sin(Math.atan2(q.y - p.y, q.x - p.x) - look.yaw), x = vw / 2 + rel * (vw / 2 - 60);
    c.fillStyle = RED;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, vh * 0.32, 32, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    sprite(c, art, "ping3a", x, vh * 0.32 + 22, 46);
  }
  if (g.trance) {
    trance(c, g, view);
  }
  stampOver(c, art, g, view);
  midnight(c, g, view);
}

function ring(c: Ctx, x: number, y: number, r: number, color: string, share: number, width: number) {
  c.lineWidth = width + 3;
  c.strokeStyle = "rgba(28,25,21,.6)";
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = width;
  c.strokeStyle = color;
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, share));
  c.stroke();
}

/** One picture is drawn here, because nobody painted a flashlight. */
function icon(c: Ctx, art: Art, name: string, x: number, y: number, size: number) {
  if (name !== "torch") return sprite(c, art, name, x, y, size);
  c.save();
  c.translate(x, y - size * 0.5);
  c.rotate(-0.7);
  c.scale(size / 40, size / 40);
  c.lineWidth = 2.5;
  c.strokeStyle = INK;
  for (const [color, points] of [["#FFE27A", [8, -8, 20, -15, 20, 15, 8, 8]], ["#D9682E", [-1, -9, 9, -9, 9, 9, -1, 9]], ["#3B4A55", [-18, -5, -1, -5, -1, 5, -18, 5]]] as const) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}

/** Your own two hands: they walk, type, throw, push things away and struggle. */
function myHands(c: Ctx, art: Art, sheet: HTMLImageElement, g: Game, look: Look, vw: number, vh: number, dt: number) {
  const dim = g.power > 0 ? 0.55 : 1 - 0.3 * nightfall(skyTime(g));
  const p = g.player, cw = sheet.width / 3, ch = sheet.height / 2, ease = Math.min(1, dt * 12);
  const turn = Math.atan2(Math.sin(look.yaw - sway.yaw), Math.cos(look.yaw - sway.yaw));
  sway.yaw = look.yaw;
  sway.x += (Math.max(-60, Math.min(60, -turn * 420)) - sway.x) * Math.min(1, dt * 8);
  sway.bob += dt * (p.walking ? 11 : 2);
  let pose = 0, up = 0.17, shake = 0;
  if (g.trance) [pose, up] = [5, 0.24 + Math.sin(g.elapsed * 11) * 0.1];
  else if (g.pulse > 0) [pose, up] = [5, 0.38];
  else if (g.grab || g.lures.some((l) => l.pulling)) [pose, up, shake] = [5, 0.3, 9];
  else if (p.poseFor > 0 && p.pose === "throw") [pose, up] = p.poseFor > 0.36 ? [3, 0.26] : [4, 0.38];
  else if (p.poseFor > 0 && p.pose === "cheer") [pose, up] = [5, 0.28 + Math.abs(Math.sin(g.elapsed * 11)) * 0.1];
  else if (g.duel) [pose, up] = p.poseFor > 0 ? [p.pose === "type0" ? 1 : 2, 0.2] : [0, 0.18];
  else if (p.walking) up = 0.12;
  sway.raise += (up - sway.raise) * ease;
  const w = Math.min(vw * (vh > vw ? 0.98 : 0.5), vh * 0.84), h = (w * ch) / cw, step = p.walking ? 1 : 0.35;
  const x = vw / 2 + sway.x + Math.sin(sway.bob * 0.5) * 16 * step + (Math.random() - 0.5) * shake, y = vh + h * 0.4 - h * sway.raise + Math.abs(Math.cos(sway.bob * 0.5)) * 14 * step + (Math.random() - 0.5) * shake;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  // Your hands are in the same dark as everything else.
  if (dim < 0.98) c.filter = `brightness(${dim.toFixed(2)})`;
  c.translate(x, y);
  c.rotate(sway.x * 0.0012);
  c.drawImage(sheet, (pose % 3) * cw, Math.floor(pose / 3) * ch, cw, ch, -w / 2, -h, w, h);
  c.restore();
  if (g.task?.id === "trash") sprite(c, art, "trash", vw * 0.5 + w * 0.26 + sway.x, vh + 40 + Math.sin(sway.bob) * 8, h * 0.75);
  // The costume, on you.
  const n = Math.floor(g.feels / 12);
  for (let i = 0; i < n; i++) {
    const a = g.elapsed * 0.9 + i * 2.4, s = Math.min(vw, vh) * 0.055;
    c.save();
    c.translate(vw / 2 + Math.cos(a) * vw * 0.46, vh * 0.55 + Math.sin(a * 1.3) * vh * 0.4);
    c.rotate(Math.sin(a * 2) * 0.5);
    c.globalAlpha = 0.85;
    c.fillStyle = ["#F2D24B", "#E88BB0", "#8FCB4F", "#F0924A", "#C9A6E4"][i % 5];
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.fillRect(-s, -s, s * 2, s * 2);
    c.strokeRect(-s, -s, s * 2, s * 2);
    c.fillStyle = "rgba(47,42,36,.45)";
    for (let j = 0; j < 3; j++) c.fillRect(-s * 0.7, -s * 0.5 + j * s * 0.45, s * (1.4 - j * 0.3), s * 0.12);
    c.restore();
  }
  c.globalAlpha = 1;
}

/** A message that caught you sits on your face until you shake it off. */
function inYourFace(c: Ctx, g: Game, vw: number, vh: number, unit: number) {
  const { tier, presses, left } = g.grab!, kind = PINGS[tier], size = (230 + tier * 70) * Math.max(0.62, unit), y = vh * 0.42;
  ring(c, vw / 2, y, size * 0.62, kind.color, left / kind.hold, 13);
  for (let i = 0; i < kind.mash; i++) {
    c.fillStyle = i < presses ? GREEN : CREAM;
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(vw / 2 + (i - (kind.mash - 1) / 2) * 34, y - size * 0.62 - 26, 13, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}
