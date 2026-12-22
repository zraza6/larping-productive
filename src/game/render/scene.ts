/** The camera and the order in which everything is drawn. */
import { NOTES, PINGS } from "../content";
import { DOG_STOPS, PULSE_RADIUS, actionLabel, finished, nearDesk, nearest, stations, stepName, type Game } from "../engine";
import { BINS, CROWN, CROWN_BASE, DESK, H, LAWN, W } from "../world";
import { hero, petSprite, project } from "./actors";
import { shadow, sprite, type Art, type Ctx, type View } from "./art";
import { lawn } from "./lawn";
import { diamond, edges, grabbed, ring, tag } from "./marks";
import { night } from "./night";

let camera = { x: 1465, y: 800, ready: false };
export function resetCamera() {
  camera = { x: 1465, y: 800, ready: false };
}

export function render(c: Ctx, g: Game, art: Art, view: View, dt: number) {
  const zoom = Math.max(0.6, Math.min(2.2, Math.sqrt((view.width * view.height) / 690000)));
  const vw = view.width / zoom, vh = view.height / zoom;
  const tx = g.player.x + (g.player.walking && g.player.dir === "side" ? g.player.facing * 50 : 0), ty = g.player.y - 46;
  if (!camera.ready) camera = { x: tx, y: ty, ready: true };
  const ease = 1 - Math.exp(-dt * 5);
  camera.x += (tx - camera.x) * ease;
  camera.y += (ty - camera.y) * ease;
  const clampAxis = (v: number, size: number, max: number) => (size >= max ? (max - size) / 2 : Math.max(0, Math.min(max - size, v - size / 2)));
  const shake = g.shake * 16;
  const cam = {
    x: clampAxis(camera.x, vw, W) + (Math.random() - 0.5) * shake, y: clampAxis(camera.y, vh, H) + (Math.random() - 0.5) * shake, w: vw, h: vh,
  };
  const scale = zoom * view.dpr;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#1C1915";
  c.fillRect(0, 0, view.width * view.dpr, view.height * view.dpr);
  c.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "medium";
  c.drawImage(art.map, 0, 0, W, H);
  c.drawImage(lawn(g), LAWN.x, LAWN.y);

  if (g.task?.id === "dog") {
    const s = DOG_STOPS[g.task.stop];
    if (s) ring(c, s.x, s.y, g.elapsed, "#E8C547");
  }
  if (g.task?.id === "trash") ring(c, BINS.x, BINS.y, g.elapsed, "#7C9A4E");
  if (g.pulse > 0) {
    const k = 1 - g.pulse / 0.45;
    c.fillStyle = `rgba(250,244,230,${0.22 * (1 - k)})`;
    c.strokeStyle = `rgba(250,244,230,${1 - k})`;
    c.lineWidth = 12 * (1 - k) + 2;
    c.beginPath();
    c.ellipse(g.player.x, g.player.y - 20, PULSE_RADIUS * k, PULSE_RADIUS * k * 0.8, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Everything that stands on the floor, back to front.
  const p = g.player;
  const things: { y: number; draw: () => void }[] = [
    { y: p.y, draw: () => hero(c, art, g) },
    { y: DESK.y, draw: () => project(c, art, g) },
    { y: g.dog.y, draw: () => petSprite(c, art, "dog", g.dog, g.elapsed, 82) },
  ];
  if (g.catOnDesk) things.push({ y: 340, draw: () => sprite(c, art, "cat-nap", 1868, 338, 74, false, 1, 1 + Math.sin(g.elapsed * 2) * 0.03) });
  else things.push({ y: g.cat.y, draw: () => petSprite(c, art, "cat", g.cat, g.elapsed, 74) });
  if (g.task?.id === "mow") {
    const side = p.dir === "side", dx = side ? p.facing * 58 : 0, dy = p.dir === "down" ? 46 : p.dir === "up" ? -26 : 4;
    const rattle = p.walking ? Math.sin(g.elapsed * 60) * 1.4 : 0;
    things.push({ y: p.y + (p.dir === "up" ? -4 : 6), draw: () => sprite(c, art, side ? "mower" : "mower-back", p.x + dx, p.y + dy + rattle, side ? 104 : 88, p.facing < 0 && side) });
  } else if (!g.choresDone.includes("mow")) things.push({ y: 640, draw: () => { shadow(c, 700, 640, 40, 9); sprite(c, art, "mower", 700, 644, 100); } });
  if (g.task?.id === "vacuum") {
    const f = p.facing;
    things.push({ y: p.y + 3, draw: () => sprite(c, art, "vacuum", p.x + f * 40, p.y + 8, 96, f < 0) });
    for (const b of g.task.bunnies) things.push({ y: b.y, draw: () => { shadow(c, b.x, b.y, 13, 5); sprite(c, art, "bunny", b.x, b.y + 3 - Math.abs(Math.sin(g.elapsed * 6 + b.x)) * 9, 38, b.x < p.x); } });
  } else if (!g.choresDone.includes("vacuum")) things.push({ y: 880, draw: () => sprite(c, art, "vacuum", 1268, 884, 84) });
  if (g.task?.id !== "trash" && !g.choresDone.includes("trash")) things.push({ y: 950, draw: () => sprite(c, art, "trash", 1664, 954, 50) });
  NOTES.forEach((n, i) => {
    if (!g.notes[i]) things.push({ y: n.y, draw: () => sprite(c, art, "note", n.x, n.y + 4, 24, false, 1, 1 + Math.sin(g.elapsed * 3 + i) * 0.08) });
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
  for (const v of g.cars) drive(v.sprite, v.x, 236, 1520 + Math.sin(g.elapsed * 20) * 0.8);
  if (g.van) drive("car-ice", g.van.x, 232);
  if (g.truck) drive("car-truck", g.truck.x, 300, 1522 + Math.sin(g.elapsed * 26) * 1.2);
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());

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

  night(c, g, cam);

  // Small markers over the things you can use.
  const near = nearest(g), px = 1 / zoom;
  for (const s of stations(g)) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d > 430) continue;
    const on = near?.id === s.id, y = s.y - 118 + Math.sin(g.elapsed * 3 + s.x) * 5, r = on ? 11 : 7;
    c.globalAlpha = Math.min(1, (430 - d) / 160);
    c.fillStyle = "#2F2A24";
    diamond(c, s.x, y, r + 4);
    c.fillStyle = s.kind === "breaker" || s.kind === "van" ? "#D9682E" : on ? "#FAF4E6" : "#E8C547";
    diamond(c, s.x, y, r);
    c.globalAlpha = 1;
  }

  for (const q of g.pings) {
    const kind = PINGS[q.tier];
    if (q.warn > 0) continue;
    const flap = Math.floor(q.age * (6 + q.tier * 2)) % 2 ? "b" : "a";
    sprite(c, art, `ping${q.tier}${flap}`, q.x, q.y + kind.size / 2 + Math.sin(q.age * 5) * 4, kind.size * 1.35, q.vx < 0 && q.tier < 2);
    tag(c, q.text, q.x, q.y + kind.size / 2 + 18, kind.color, q.tier === 0 || q.tier === 1 ? "#2F2A24" : "#FAF4E6", 13 * px);
  }

  for (const q of g.particles) {
    c.globalAlpha = Math.min(1, (1 - q.age / q.life) * 1.6);
    if (q.sprite) sprite(c, art, q.sprite, q.x, q.y + q.size / 2, q.size);
    else {
      c.fillStyle = q.color;
      c.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
  }
  c.globalAlpha = 1;

  if (!finished(g)) {
    const y = DESK.y - 128 - Math.min(12, g.steps - g.done) * 10;
    if (Math.hypot(p.x - DESK.x, p.y - DESK.y) < 520) tag(c, g.plan.project, DESK.x, y, "#7A3B2E", "#FAF4E6", 15 * px);
    if (g.work > 0) {
      const w = 170 * px;
      c.fillStyle = "#2F2A24";
      c.fillRect(DESK.x - w / 2 - 3 * px, y + 16 * px, w + 6 * px, 16 * px);
      c.fillStyle = g.flow > 0.95 ? "#E8C547" : "#7C9A4E";
      c.fillRect(DESK.x - w / 2, y + 19 * px, w * Math.min(1, g.work), 10 * px);
      if (g.working) tag(c, `${stepName(g)}  ·  flow ×${(1 + g.flow).toFixed(1)}`, DESK.x, y + 48 * px, "#FAF4E6", "#2F2A24", 13 * px);
    }
  }
  if (g.grass > 0) {
    c.strokeStyle = "#E8C547";
    c.lineWidth = 7;
    c.beginPath();
    c.arc(p.x, p.y - 55, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.grass);
    c.stroke();
  }
  const label = actionLabel(g);
  if (label && !g.working && !g.grab && g.phase === "play") tag(c, view.touch ? label : `E  ${label}`, p.x, p.y - 142, nearDesk(g) ? "#3A4B2A" : "#2F2A24", "#FAF4E6", 15 * px);
  if (g.grab) grabbed(c, art, g, px);

  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 ${17 * px}px Inter, system-ui, sans-serif`;
  for (const f of g.floaters) {
    c.globalAlpha = Math.min(1, (2 - f.age) * 1.5);
    c.lineWidth = 5 * px;
    c.lineJoin = "round";
    c.strokeStyle = f.good ? "#2F3D22" : "#5A2219";
    c.strokeText(f.text, f.x, f.y - f.age * 34);
    c.fillStyle = "#FAF4E6";
    c.fillText(f.text, f.x, f.y - f.age * 34);
  }
  c.globalAlpha = 1;
  edges(c, art, g, view, cam, zoom);
}
