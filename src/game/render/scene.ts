/** The camera and the order in which everything is drawn. */

import { NOTES, PINGS } from "../content";
import { EVENING_MINUTES, PULSE_RADIUS, bossPhase, lure, type Game } from "../engine";
import { LURES } from "../content";
import { CROWN, CROWN_BASE, H, LAWN, UP, W, upstairs } from "../world";
import { bossHeight, drawBoss, drawHero, drawLure, petSprite } from "./actors";
import { CREAM, INK, calm, shadow, shout, sprite, tag, type Art, type Cam, type Ctx, type View } from "./art";
import { fire, shows } from "./films";
import { lawn } from "./lawn";
import { shine } from "./shine";
import { night } from "./night";
import { airSigns, edges, floorSigns, stampOver } from "./signs";

let camera = { x: 1465, y: 800, focus: 1, ready: false, high: false };
export function resetCamera() {
  camera = { x: 1465, y: 800, focus: 1, ready: false, high: false };
}

/** Follows the player, and leans in when it matters. */
function look(g: Game, view: View, dt: number): Cam {
  const p = g.player, b = g.boss, opening = g.elapsed < 1.9 && !g.duel;
  const want = opening ? 0.92 : g.duel ? 1.28 : g.trance ? 1.35 : g.phase === "send" ? 1.5 : g.grab ? 1.14 : bossPhase(g) === 3 ? 0.96 : 1;
  camera.focus += (want - camera.focus) * (1 - Math.exp(-dt * 4));
  const zoom = Math.max(0.58, Math.min(2.6, Math.sqrt((view.width * view.height) / 690000))) * camera.focus;
  const w = view.width / zoom, h = view.height / zoom;
  // The evening opens on the desk, where the boss lands.
  const tx = opening ? b.x : g.duel ? (p.x + b.x) / 2 : p.x + (p.walking && p.dir === "side" ? p.facing * 60 : 0);
  const ty = opening ? b.y - 90 : p.y - (g.duel ? 110 : 46) - (view.height > view.width ? 45 : 0);
  const high = upstairs(p), room = high ? UP : { x: 0, y: 0, w: W, h: H };
  if (!camera.ready || camera.high !== high) Object.assign(camera, { x: tx, y: ty, ready: true, high });
  const ease = 1 - Math.exp(-dt * 5);
  camera.x += (tx - camera.x) * ease;
  camera.y += (ty - camera.y) * ease;
  const clamp = (v: number, size: number, from: number, max: number) => from + (size >= max ? (max - size) / 2 : Math.max(0, Math.min(max - size, v - from - size / 2)));
  const shake = calm() ? 0 : g.shake * 18;
  return { x: clamp(camera.x, w, room.x, room.w) + (Math.random() - 0.5) * shake, y: clamp(camera.y, h, room.y, room.h) + (Math.random() - 0.5) * shake, w, h, zoom };
}

export function render(c: Ctx, g: Game, art: Art, view: View, dt: number) {
  const cam = look(g, view, dt), scale = cam.zoom * view.dpr, px = 1 / cam.zoom, p = g.player;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#1C1915";
  c.fillRect(0, 0, view.width * view.dpr, view.height * view.dpr);
  c.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "medium";
  if (upstairs(p)) {
    if (art.up) c.drawImage(art.up, UP.x, UP.y, UP.w, UP.h);
  } else {
    c.drawImage(art.map, 0, 0, W, H);
    c.drawImage(lawn(g), LAWN.x, LAWN.y);
  }
  shine(c, art, g);
  floorSigns(c, g);
  shows(c, art, g, true);
  if (g.pulse > 0) pulse(c, g);
  actors(c, art, g);

  // The oak covers whoever hides behind it, but never completely.
  if (p.y < CROWN_BASE && p.x < 480) {
    c.save();
    c.beginPath();
    CROWN.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip();
    c.globalAlpha = 0.72;
    c.drawImage(art.map, 0, 0, W, H);
    c.restore();
  }
  fire(c, art, g);
  night(c, g, cam);
  airSigns(c, art, g, view, px, cam);
  flying(c, art, g, px);
  shows(c, art, g, false);
  for (const f of g.floaters) {
    c.globalAlpha = Math.min(1, (1.7 - f.age) * 2);
    const pop = f.age < 0.12 ? 1.5 - f.age * 4 : 1;
    shout(c, f.text, f.x, f.y - f.age * 44, 21 * px * pop, CREAM, f.good ? "#3F6420" : "#8E2A1E");
  }
  c.globalAlpha = 1;
  if (!g.duel && g.boss.hp > 0 && g.boss.drop <= 0 && Math.hypot(p.x - g.boss.x, p.y - g.boss.y) < 560) {
    tag(c, g.plan.name, g.boss.x, g.boss.y - bossHeight(g) - 22, "#7A3B2E", CREAM, 15 * px, INK);
  }
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  edges(c, art, g, view, cam);
  if (g.trance) trance(c, g, view);
  stampOver(c, art, g, view);
  midnight(c, g, view);
}

function pulse(c: Ctx, g: Game) {
  const k = 1 - g.pulse / 0.45;
  c.fillStyle = `rgba(250,244,230,${0.3 * (1 - k)})`;
  c.strokeStyle = `rgba(250,244,230,${1 - k})`;
  c.lineWidth = 16 * (1 - k) + 2;
  c.beginPath();
  c.ellipse(g.player.x, g.player.y - 20, PULSE_RADIUS * k, PULSE_RADIUS * k * 0.8, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

/** Everything that stands on the floor, back to front. */
function actors(c: Ctx, art: Art, g: Game) {
  const p = g.player, t = g.elapsed, things: { y: number; draw: () => void }[] = [
    { y: p.y, draw: () => drawHero(c, art, g) }, { y: g.boss.y, draw: () => drawBoss(c, art, g) },
    { y: g.dog.y, draw: () => petSprite(c, art, "dog", g.dog, t, 84) },
  ];
  for (const l of g.lures) things.push({ y: lure(l.id).by - 2, draw: () => drawLure(c, art, g, l) });
  const alive = (id: string) => g.lures.some((l) => l.id === id);
  // Upstairs the picture has no arcade and no piano in it, because they may walk up to you.
  for (const l of LURES) if (upstairs({ y: l.y }) && !alive(l.id)) things.push({ y: l.by - 2, draw: () => sprite(c, art, `${l.id}0`, l.bx, l.by, l.size) });
  if (g.catOnDesk) things.push({ y: 340, draw: () => sprite(c, art, "cat-nap", 1812, 338, 78, { sy: 1 + Math.sin(t * 2) * 0.03 }) });
  else things.push({ y: g.cat.y, draw: () => petSprite(c, art, "cat", g.cat, t, 76) });
  if (g.task?.id === "mow") {
    const side = p.dir === "side", dx = side ? p.facing * 58 : 0, dy = p.dir === "down" ? 46 : p.dir === "up" ? -26 : 4;
    const rattle = p.walking ? Math.sin(t * 60) * 1.8 : 0;
    things.push({ y: p.y + (p.dir === "up" ? -4 : 6), draw: () => sprite(c, art, side ? "mower" : "mower-back", p.x + dx, p.y + dy + rattle, side ? 106 : 90, { flip: p.facing < 0 && side }) });
  } else if (!alive("mow") && !g.choresDone.includes("mow")) things.push({ y: 640, draw: () => { shadow(c, 700, 640, 40, 9); sprite(c, art, "mower", 700, 644, 104); } });
  if (g.task?.id === "vacuum") {
    things.push({ y: p.y + 3, draw: () => sprite(c, art, "vacuum", p.x + p.facing * 40, p.y + 8, 100, { flip: p.facing < 0 }) });
    for (const b of g.task.bunnies) things.push({ y: b.y, draw: () => { shadow(c, b.x, b.y, 13, 5); sprite(c, art, "bunny", b.x, b.y + 3 - Math.abs(Math.sin(t * 6 + b.x)) * 11, 42, { flip: b.x < p.x }); } });
  } else if (g.legit.includes("vacuum") && !g.choresDone.includes("vacuum")) things.push({ y: 700, draw: () => sprite(c, art, "vacuum", 1252, 704, 88) });
  if (g.task?.id !== "trash" && !g.choresDone.includes("trash")) things.push({ y: 950, draw: () => sprite(c, art, "trash", 1664, 954, 50) });
  NOTES.forEach((n, i) => {
    if (!g.notes[i]) things.push({ y: n.y, draw: () => sprite(c, art, "note", n.x, n.y + 4, 26, { sy: 1 + Math.sin(t * 3 + i) * 0.1, spin: Math.sin(t * 2 + i) * 0.15 }) });
  });
  // Traffic turns see-through when you stand behind it, so nobody gets lost on the sidewalk.
  const drive = (name: string, x: number, size: number, y = 1522) =>
    things.push({
      y: 1505,
      draw: () => {
        c.globalAlpha = p.y > 1335 && Math.abs(p.x - x) < size * 0.6 ? 0.5 : 1;
        sprite(c, art, name, x, y, size);
        c.globalAlpha = 1;
      },
    });
  for (const v of g.cars) drive(v.sprite, v.x, 236, 1520 + Math.sin(t * 20) * 0.8);
  if (g.van) drive("car-ice", g.van.x, 232);
  if (g.truck) drive("car-truck", g.truck.x, 300, 1522 + Math.sin(t * 26) * 1.2);
  things.sort((a, b) => a.y - b.y).forEach((x) => x.draw());
}

/** Messages, paper, masks and sparks. */
function flying(c: Ctx, art: Art, g: Game, px: number) {
  for (const q of g.pings) {
    const kind = PINGS[q.tier];
    if (q.warn > 0) continue;
    const flap = Math.floor(q.age * (6 + q.tier * 2)) % 2 ? "b" : "a";
    sprite(c, art, `ping${q.tier}${flap}`, q.x, q.y + kind.size / 2 + Math.sin(q.age * 5) * 5, kind.size * 1.4, { flip: q.vx < 0 && q.tier < 2, spin: Math.sin(q.age * 6) * 0.08 });
    tag(c, q.text, q.x, q.y + kind.size / 2 + 20, kind.color, q.tier < 2 ? INK : CREAM, 13 * px);
  }
  for (const b of g.balls) {
    const k = b.age / b.time;
    if (k < 0) continue;
    const x = b.x + (b.tx - b.x) * k, y = b.y + (b.ty - b.y) * k - Math.sin(k * Math.PI) * 190;
    sprite(c, art, "fx-paper", x, y + 26, 54, { spin: g.elapsed * 9 });
  }
  for (const f of g.flyers) {
    const k = f.age / f.time;
    if (k < 0) continue;
    const e = k * k * (3 - 2 * k), x = f.x + (g.boss.x - f.x) * e, y = f.y + (g.boss.y - 90 - f.y) * e - Math.sin(k * Math.PI) * 150;
    c.globalAlpha = 0.35;
    for (let i = 1; i < 5; i++) {
      const s = Math.max(0, e - i * 0.05);
      sprite(c, art, f.sprite, f.x + (g.boss.x - f.x) * s, f.y + (g.boss.y - 90 - f.y) * s - Math.sin(s * Math.PI) * 150 + 20, 44 - i * 7);
    }
    c.globalAlpha = 1;
    sprite(c, art, f.sprite, x, y + 24, 54, { spin: g.elapsed * 11 });
  }
  for (const q of g.particles) {
    c.globalAlpha = Math.min(1, (1 - q.age / q.life) * 1.6);
    if (q.sprite) sprite(c, art, q.sprite, q.x, q.y + q.size / 2, q.size * (q.sprite === "fx-puff" ? 0.6 + q.age * 1.4 : 1), { spin: q.sprite === "fx-star" ? 0 : q.spin * q.age });
    else {
      c.save();
      c.translate(q.x, q.y);
      c.rotate(q.spin * q.age);
      c.fillStyle = q.color;
      c.fillRect(-q.size / 2, -q.size / 2, q.size, q.size);
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

/** Fake happiness, seen from the inside. */
export function trance(c: Ctx, g: Game, view: View) {
  const x = view.width / 2, y = view.height / 2, r = Math.hypot(x, y);
  c.save();
  c.translate(x, y);
  c.rotate(g.elapsed * 0.35);
  c.globalAlpha = 0.16;
  for (let i = 0; i < 16; i += 2) {
    c.fillStyle = i % 4 ? "#FFE27A" : "#FFF3D0";
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
    c.fill();
  }
  c.restore();
  for (let i = 0; i < 26; i++) {
    const cx = (i * 197.3) % view.width, cy = (i * 91.7 + g.elapsed * (170 + (i % 5) * 45)) % view.height;
    c.save();
    c.translate(cx, cy);
    c.rotate(g.elapsed * 5 + i);
    c.fillStyle = ["#E8C547", "#D9682E", "#8FCB4F", "#E88BB0", "#FAF4E6"][i % 5];
    c.fillRect(-6, -3, 12, 6);
    c.restore();
  }
}

/** Midnight creeps in from the sides. */
export function midnight(c: Ctx, g: Game, view: View) {
  const danger = Math.max(0, (g.time - EVENING_MINUTES + 45) / 45);
  if (danger <= 0 || g.mode === "chill") return;
  const x = view.width / 2, y = view.height / 2, grad = c.createRadialGradient(x, y, Math.min(view.width, view.height) * 0.42, x, y, Math.max(view.width, view.height) * 0.62);
  grad.addColorStop(0, "rgba(150,40,30,0)");
  grad.addColorStop(1, `rgba(150,40,30,${danger * (0.5 + Math.sin(g.elapsed * 5) * 0.14)})`);
  c.fillStyle = grad;
  c.fillRect(0, 0, view.width, view.height);
}
