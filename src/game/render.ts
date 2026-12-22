import type { SpotKind } from "./content";
import { EVENING_MINUTES, H, PULSE_RADIUS, W, monsterRadius, nearMonster, nearSpot, type Game, type Rect } from "./engine";

const C = {
  parchment: "#F2E6C9", cream: "#FAF4E6", ink: "#2F2A24", leather: "#8B7355",
  gold: "#B08D57", oxblood: "#7A3B2E", green: "#3A4B2A", night: "#1C1915",
};

type Ctx = CanvasRenderingContext2D;

function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 2.5;
    c.stroke();
  }
}

function shadow(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.fillStyle = "rgba(47,42,36,.22)";
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

function icon(c: Ctx, kind: SpotKind, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.lineWidth = 2.5;
  c.strokeStyle = C.ink;
  switch (kind) {
    case "book":
      box(c, -17, -11, 34, 9, 2, C.oxblood, C.ink);
      box(c, -14, -2, 30, 9, 2, C.gold, C.ink);
      break;
    case "screen":
      box(c, -18, -17, 36, 23, 3, C.ink);
      box(c, -14, -13, 28, 15, 1, C.cream);
      box(c, -9, 6, 18, 4, 1, C.ink);
      break;
    case "headphones":
      c.beginPath();
      c.arc(0, 2, 13, Math.PI, 0);
      c.stroke();
      box(c, -18, 0, 9, 13, 3, C.oxblood, C.ink);
      box(c, 9, 0, 9, 13, 3, C.oxblood, C.ink);
      break;
    case "cup":
      box(c, -11, -9, 20, 19, 4, C.cream, C.ink);
      c.beginPath();
      c.arc(11, 0, 5, -1.4, 1.4);
      c.stroke();
      break;
    case "broom":
      c.beginPath();
      c.moveTo(10, -20);
      c.lineTo(-3, 2);
      c.stroke();
      box(c, -14, 0, 18, 12, 2, C.gold, C.ink);
      break;
    case "phone":
      box(c, -8, -15, 16, 27, 3, C.ink);
      box(c, -5.5, -11, 11, 18, 1, C.gold);
      break;
    case "paper":
      box(c, -13, -15, 26, 27, 1, C.cream, C.ink);
      c.fillStyle = C.leather;
      for (let i = 0; i < 4; i++) c.fillRect(-8, -9 + i * 5, i % 2 ? 11 : 16, 2);
      break;
    case "lamp":
      c.beginPath();
      c.moveTo(0, 10);
      c.lineTo(0, -6);
      c.stroke();
      c.beginPath();
      c.moveTo(-14, -5);
      c.lineTo(-7, -18);
      c.lineTo(7, -18);
      c.lineTo(14, -5);
      c.closePath();
      c.fillStyle = C.gold;
      c.fill();
      c.stroke();
      break;
  }
  c.restore();
}

function room(c: Ctx, g: Game) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, W, H);
  box(c, 24, 20, W - 48, H - 36, 10, C.leather, C.ink);
  c.fillStyle = C.parchment;
  c.fillRect(32, 84, W - 64, H - 108);
  c.strokeStyle = "rgba(139,115,85,.28)";
  c.lineWidth = 1.5;
  for (let y = 84, row = 0; y < H - 24; y += 36, row++) {
    c.beginPath();
    c.moveTo(32, y);
    c.lineTo(W - 32, y);
    for (let x = 32 + (row % 2 ? 70 : 140); x < W - 32; x += 140) {
      c.moveTo(x, y);
      c.lineTo(x, Math.min(y + 36, H - 24));
    }
    c.stroke();
  }
  c.fillStyle = "rgba(139,115,85,.22)";
  c.beginPath();
  c.ellipse(g.monster.x, g.monster.y + 12, 170, 112, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(122,59,46,.35)";
  c.lineWidth = 3;
  c.stroke();
  // Windows darken as the evening runs out.
  const late = g.time / EVENING_MINUTES;
  for (const x of [120, 390, 760]) {
    box(c, x, 32, 80, 40, 3, `rgb(${Math.round(176 - 140 * late)},${Math.round(125 - 95 * late)},${Math.round(80 - 55 * late)})`, C.ink);
    c.beginPath();
    c.moveTo(x + 40, 32);
    c.lineTo(x + 40, 72);
    c.stroke();
  }
}

function furniture(c: Ctx, g: Game, r: Rect) {
  shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 4, 8);
  if (g.evening.location === "library") {
    box(c, r.x, r.y, r.w, r.h, 3, C.ink);
    const spines = [C.oxblood, C.gold, C.green, C.cream, C.leather];
    for (let y = r.y + 6, i = 0; y < r.y + r.h - 10; y += 11, i++) {
      c.fillStyle = spines[i % spines.length];
      c.fillRect(r.x + 5, y, r.w - 10, 8);
    }
  } else if (g.evening.location === "cafe") {
    box(c, r.x, r.y, r.w, r.h, 29, C.gold, C.ink);
    box(c, r.x + 20, r.y + 18, 17, 17, 8, C.cream, C.ink);
  } else if (r.h > 100) {
    box(c, r.x, r.y, r.w, r.h, 6, C.leather, C.ink);
    box(c, r.x + 7, r.y + 8, r.w - 14, 32, 6, C.cream, C.ink);
    box(c, r.x + 4, r.y + 50, r.w - 8, r.h - 54, 5, C.green, C.ink);
  } else {
    box(c, r.x, r.y, r.w, r.h, 4, C.gold, C.ink);
    c.strokeStyle = C.ink;
    c.beginPath();
    c.moveTo(r.x + r.w / 2, r.y);
    c.lineTo(r.x + r.w / 2, r.y + r.h);
    c.stroke();
  }
}

function monster(c: Ctx, g: Game) {
  const r = monsterRadius(g);
  const { x, y } = g.monster;
  const angry = Math.min(1, g.ignored / 45);
  shadow(c, x, y + r * 0.85, r * 0.95, r * 0.28);
  c.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const wob = Math.sin(a * 6 + g.elapsed * (2 + angry * 4)) * (2 + angry * 3.5) + Math.sin(a * 3 - g.elapsed * 1.6) * 2.5;
    const px = x + Math.cos(a) * (r + wob);
    const py = y + Math.sin(a) * (r + wob) * 0.93;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = C.oxblood;
  c.fill();
  c.strokeStyle = C.ink;
  c.lineWidth = 3;
  c.stroke();
  // Unfinished pages sticking out of it: one per remaining step.
  const left = g.steps - g.done;
  for (let i = 0; i < left; i++) {
    const a = -Math.PI * 0.95 + (i / Math.max(1, left - 1)) * Math.PI * 0.9;
    c.save();
    c.translate(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.9);
    c.rotate(a + Math.PI / 2 + Math.sin(g.elapsed * 2 + i) * 0.12);
    box(c, -6, -11, 12, 16, 1, C.cream, C.ink);
    c.restore();
  }
  const look = Math.atan2(g.player.y - y, g.player.x - x);
  for (const s of [-1, 1]) {
    c.fillStyle = C.cream;
    c.beginPath();
    c.ellipse(x + s * r * 0.33, y - r * 0.1, r * 0.2, g.working ? r * 0.07 : r * 0.22, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = C.ink;
    c.beginPath();
    c.arc(x + s * r * 0.33 + Math.cos(look) * r * 0.08, y - r * 0.1 + Math.sin(look) * r * 0.08, r * (g.working ? 0.05 : 0.09), 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = C.ink;
  c.lineWidth = 3;
  c.beginPath();
  if (g.working) c.arc(x, y + r * 0.62, r * 0.22, Math.PI * 1.1, Math.PI * 1.9);
  else c.arc(x, y + r * 0.22, r * 0.3, 0.15, Math.PI - 0.15);
  c.stroke();
  if (g.work > 0) {
    c.lineWidth = 8;
    c.strokeStyle = "rgba(47,42,36,.25)";
    c.beginPath();
    c.arc(x, y, r + 20, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = C.green;
    c.beginPath();
    c.arc(x, y, r + 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.work);
    c.stroke();
  }
}

function player(c: Ctx, g: Game) {
  const { x, y, facing, walking, stun } = g.player;
  const step = walking ? Math.sin(g.elapsed * 14) * 4 : 0;
  shadow(c, x, y + 14, 14, 5);
  c.save();
  c.translate(x + (stun > 0 ? Math.sin(g.elapsed * 60) * 3 : 0), y);
  box(c, -8, 5 + Math.max(0, step) * -0.6, 6, 10, 2, C.ink);
  box(c, 2, 5 + Math.max(0, -step) * -0.6, 6, 10, 2, C.ink);
  box(c, -12, -12, 24, 21, 8, C.green, C.ink);
  box(c, -10, -32, 20, 21, 9, "#D9B48A", C.ink);
  box(c, -11, -35, 22, 10, 5, C.ink);
  c.fillStyle = C.ink;
  c.fillRect(facing * 3 - 4, -22, 2.5, 4);
  c.fillRect(facing * 3 + 2, -22, 2.5, 4);
  c.restore();
}

function label(c: Ctx, text: string, x: number, y: number, fill: string, color: string, size = 13) {
  c.font = `600 ${size}px Inter, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(text).width + 16;
  const cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
  box(c, cx - w / 2, y - size * 0.85, w, size * 1.7, 5, fill);
  c.fillStyle = color;
  c.fillText(text, cx, y + 0.5);
}

export function render(c: Ctx, g: Game, touch: boolean) {
  room(c, g);
  const near = nearSpot(g);

  // Everything standing on the floor, drawn back to front.
  const things: { y: number; draw: () => void }[] = [
    { y: g.monster.y, draw: () => monster(c, g) },
    { y: g.player.y, draw: () => player(c, g) },
  ];
  for (const r of g.furniture) things.push({ y: r.y + r.h - 10, draw: () => furniture(c, g, r) });
  for (const r of g.clutter) {
    things.push({
      y: r.y + r.h - 10,
      draw: () => {
        shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 7);
        box(c, r.x, r.y + 8, r.w, r.h - 8, 3, C.gold, C.ink);
        box(c, r.x + 6, r.y - 5, r.w - 14, 15, 2, C.cream, C.ink);
      },
    });
  }
  g.spots.forEach((s, i) =>
    things.push({
      y: s.y,
      draw: () => {
        c.globalAlpha = s.used ? 0.4 : 1;
        shadow(c, s.x, s.y + 20, 32, 8);
        box(c, s.x - 30, s.y - 8, 60, 28, 5, C.leather, i === near ? C.gold : C.ink);
        icon(c, s.quest.kind, s.x, s.y - 12);
        c.globalAlpha = 1;
      },
    }),
  );
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());

  if (g.pulse > 0) {
    const k = 1 - g.pulse / 0.4;
    c.strokeStyle = C.green;
    c.lineWidth = 10 * (1 - k) + 1;
    c.beginPath();
    c.arc(g.player.x, g.player.y, PULSE_RADIUS * k, 0, Math.PI * 2);
    c.stroke();
  }

  for (const d of g.distractions) label(c, d.label, d.x, d.y + Math.sin(d.age * 5) * 3, C.oxblood, C.cream);

  // Night closes in around you.
  const late = g.time / EVENING_MINUTES;
  const dark = c.createRadialGradient(g.player.x, g.player.y, 130, g.player.x, g.player.y, 620);
  dark.addColorStop(0, "rgba(28,25,21,0)");
  dark.addColorStop(1, `rgba(28,25,21,${0.15 + late * 0.6})`);
  c.fillStyle = dark;
  c.fillRect(0, 0, W, H);

  g.spots.forEach((s, i) => {
    if (!s.used) label(c, s.quest.title, s.x, s.y + 38, i === near ? C.ink : C.cream, i === near ? C.cream : C.ink, 12);
  });
  const key = touch ? "Do it" : "E";
  if (near >= 0) label(c, `${key}: take a look`, g.player.x, g.player.y - 52, C.ink, C.cream);
  else if (nearMonster(g) && !g.working) label(c, `Hold ${key}: just one small step`, g.player.x, g.player.y - 52, C.green, C.cream);

  c.textAlign = "center";
  c.font = "700 16px Inter, system-ui, sans-serif";
  for (const f of g.floaters) {
    c.globalAlpha = Math.min(1, 2 - f.age * 1.1);
    c.lineWidth = 5;
    c.strokeStyle = C.cream;
    c.strokeText(f.text, f.x, f.y - f.age * 26);
    c.fillStyle = f.good ? C.green : C.oxblood;
    c.fillText(f.text, f.x, f.y - f.age * 26);
    c.globalAlpha = 1;
  }
}
