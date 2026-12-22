/** Labels, rings and the arrows at the edge of the screen. */
import { PINGS } from "../content";
import { DOG_STOPS, EVENING_MINUTES, finished, type Game } from "../engine";
import { BINS, BREAKER, DESK, LAWN } from "../world";
import { sprite, type Art, type Ctx, type View } from "./art";

export function ring(c: Ctx, x: number, y: number, t: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 6;
  const k = (t * 0.9) % 1;
  for (const [r, a] of [[44, 1], [44 + k * 40, 1 - k]]) {
    c.globalAlpha = a;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
}

export function diamond(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.fill();
}

export function tag(c: Ctx, text: string, x: number, y: number, fill: string, color: string, size: number) {
  c.font = `700 ${size}px Inter, system-ui, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const w = c.measureText(text).width + size * 1.2, h = size * 1.75;
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, size * 0.35);
  c.fill();
  c.fillStyle = color;
  c.fillText(text, x, y + size * 0.05);
}

export function grabbed(c: Ctx, art: Art, g: Game, px: number) {
  const { tier, presses, left } = g.grab!, kind = PINGS[tier], p = g.player;
  const wob = Math.sin(g.elapsed * 30) * 5;
  sprite(c, art, `ping${tier}${Math.floor(g.elapsed * 12) % 2 ? "a" : "b"}`, p.x + wob, p.y - 70 + kind.size * 0.4, kind.size * 1.35);
  c.strokeStyle = "rgba(47,42,36,.6)";
  c.lineWidth = 9;
  c.beginPath();
  c.arc(p.x, p.y - 62, 74, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = kind.color;
  c.beginPath();
  c.arc(p.x, p.y - 62, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left / kind.hold));
  c.stroke();
  for (let i = 0; i < kind.mash; i++) {
    c.fillStyle = i < presses ? "#7C9A4E" : "#FAF4E6";
    c.strokeStyle = "#2F2A24";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(p.x + (i - (kind.mash - 1) / 2) * 24 * px, p.y - 160, 8 * px, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
}

/** Arrows at the edge of the screen: where to go, and what is coming at you. */
export function edges(c: Ctx, art: Art, g: Game, view: View, cam: { x: number; y: number }, zoom: number) {
  c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const point = (wx: number, wy: number, color: string, icon: string, size: number, always = false) => {
    const sx = (wx - cam.x) * zoom, sy = (wy - cam.y) * zoom;
    const inside = sx > 30 && sy > 90 && sx < view.width - 30 && sy < view.height - 60;
    if (inside && !always) return;
    const x = Math.max(44, Math.min(view.width - 44, sx)), y = Math.max(140, Math.min(view.height - 130, sy));
    c.fillStyle = color;
    c.strokeStyle = "#2F2A24";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    const a = Math.atan2(sy - y, sx - x);
    if (!inside) {
      c.beginPath();
      c.moveTo(x + Math.cos(a) * (size + 14), y + Math.sin(a) * (size + 14));
      c.lineTo(x + Math.cos(a + 0.45) * (size + 2), y + Math.sin(a + 0.45) * (size + 2));
      c.lineTo(x + Math.cos(a - 0.45) * (size + 2), y + Math.sin(a - 0.45) * (size + 2));
      c.closePath();
      c.fill();
    }
    sprite(c, art, icon, x, y + size * 0.72, size * 1.45);
  };
  if (g.phase !== "play") return;
  if (g.task?.id === "trash") point(BINS.x, BINS.y - 40, "#7C9A4E", "trash", 21);
  else if (g.task?.id === "dog" && DOG_STOPS[g.task.stop]) point(DOG_STOPS[g.task.stop].x, DOG_STOPS[g.task.stop].y, "#E8C547", "ball", 21);
  else if (g.task?.id === "vacuum" && g.task.bunnies[0]) point(g.task.bunnies[0].x, g.task.bunnies[0].y, "#E8C547", "bunny", 21);
  else if (g.task?.id === "mow") point(LAWN.x + LAWN.w / 2, LAWN.y + LAWN.h / 2, "#7C9A4E", "mower", 21);
  else if (!finished(g)) point(DESK.x, DESK.y - 60, "#7A3B2E", "proj-smug", 21);
  if (g.power > 0) point(BREAKER.x, BREAKER.y, "#E8C547", "bolt-z", 19);
  if (g.van && !g.van.served && g.van.stay > 0) point(1465, 1400, "#FAF4E6", "car-ice", 21);
  for (const q of g.pings) {
    if (q.warn > 0 && Math.sin(g.elapsed * 22) > -0.3) point(q.x, q.y, "#B3382C", "ping3a", 27, true);
  }
  // Midnight creeps in from the sides.
  const danger = Math.max(0, (g.time - EVENING_MINUTES + 45) / 45);
  if (danger > 0 && g.mode !== "chill") {
    const grad = c.createRadialGradient(view.width / 2, view.height / 2, Math.min(view.width, view.height) * 0.42, view.width / 2, view.height / 2, Math.max(view.width, view.height) * 0.62);
    grad.addColorStop(0, "rgba(122,40,30,0)");
    grad.addColorStop(1, `rgba(122,40,30,${danger * (0.45 + Math.sin(g.elapsed * 5) * 0.12)})`);
    c.fillStyle = grad;
    c.fillRect(0, 0, view.width, view.height);
  }
}
