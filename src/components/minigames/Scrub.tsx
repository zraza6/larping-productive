"use client";

import { useEffect, useRef, useState } from "react";
import atlas from "@/game/atlas.json";
import { play } from "@/game/audio";
import { Sprite } from "../ui";
import { Progress } from "./Progress";
import type { Props } from "./types";

const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;

const SW = 640, SH = 360;

export function Scrub({ kind, portrait, onDone }: Props & { kind: "dishes" | "mirror"; portrait: string }) {
  const base = useRef<HTMLCanvasElement>(null), dirt = useRef<HTMLCanvasElement>(null), tool = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [share, setShare] = useState(0);
  const rounds = kind === "dishes" ? 3 : 1;
  const finish = useRef(onDone);
  const began = useRef(0);
  useEffect(() => {
    finish.current = onDone;
  });

  useEffect(() => {
    const d = dirt.current?.getContext("2d", { willReadFrequently: false }), b = base.current?.getContext("2d"), stage = dirt.current;
    if (!d || !b || !stage) return;
    if (!began.current) began.current = performance.now();
    const circle = kind === "dishes", cx = 320, cy = 205, r = 122, brush = circle ? 34 : 40;
    const points: { x: number; y: number; done: boolean }[] = [];
    for (let x = 100; x <= 540; x += 18) {
      for (let y = 80; y <= 330; y += 18) {
        if (circle ? Math.hypot(x - cx, y - cy) < r - 14 : x > 112 && x < 528 && y > 88 && y < 292) points.push({ x, y, done: false });
      }
    }
    let live = true, last = 0, scrubbed = 0;
    d.globalCompositeOperation = "source-over";
    d.clearRect(0, 0, SW, SH);
    b.clearRect(0, 0, SW, SH);
    const splash = (n: number, colors: string[]) => {
      for (let i = 0; i < n; i++) {
        const p = points[Math.floor(Math.random() * points.length)];
        d.fillStyle = colors[i % colors.length];
        d.beginPath();
        d.ellipse(p.x, p.y, 10 + Math.random() * 20, 7 + Math.random() * 12, Math.random() * 3, 0, Math.PI * 2);
        d.fill();
      }
    };
    if (circle) {
      const img = new Image();
      img.onload = () => {
        if (!live) return;
        const put = (c: CanvasRenderingContext2D, name: string) => {
          const [x, y, w, h] = RECTS[name];
          c.drawImage(img, x, y, w, h, cx - r, cy - r, r * 2, r * 2);
        };
        put(b, "plate");
        put(d, "plate-d");
        splash(8 + round * 4, ["rgba(122,59,46,.75)", "rgba(176,141,87,.8)", "rgba(90,70,40,.7)"]);
      };
      img.src = "/art/atlas.webp";
    } else {
      d.fillStyle = "rgba(205,196,174,.97)";
      d.fillRect(100, 78, 440, 224);
      splash(46, ["rgba(236,230,212,.8)", "rgba(178,168,146,.6)", "rgba(250,246,234,.7)"]);
    }
    const wipe = (x: number, y: number) => {
      d.globalCompositeOperation = "destination-out";
      d.beginPath();
      d.arc(x, y, brush, 0, Math.PI * 2);
      d.fill();
      let fresh = 0;
      for (const p of points) {
        if (!p.done && Math.hypot(p.x - x, p.y - y) < brush) {
          p.done = true;
          fresh++;
        }
      }
      if (tool.current) {
        tool.current.style.left = `${(x / SW) * 100}%`;
        tool.current.style.top = `${(y / SH) * 100}%`;
      }
      if (!fresh) return;
      scrubbed += fresh;
      if (scrubbed > 14) {
        scrubbed = 0;
        void play("scrub");
      }
      const s = points.filter((p) => p.done).length / points.length;
      setShare(s);
      if (s > 0.93 && live) {
        live = false;
        d.clearRect(0, 0, SW, SH);
        void play("good");
        setTimeout(() => {
          setShare(0);
          if (round + 1 < rounds) setRound(round + 1);
          else finish.current(performance.now() - began.current < 20000 ? 1 : 0.7);
        }, kind === "mirror" ? 1500 : 450);
      }
    };
    const at = { x: 320, y: 60 }, keys = new Set<string>();
    const move = (e: PointerEvent) => {
      if (!live) return;
      const box = stage.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * SW, y = ((e.clientY - box.top) / box.height) * SH;
      // Fill the gaps when the pointer moves fast.
      const steps = Math.min(12, Math.ceil(Math.hypot(x - at.x, y - at.y) / 18)) || 1, sx = at.x, sy = at.y;
      const jump = e.type === "pointerdown";
      for (let i = jump ? steps : 1; i <= steps && live; i++) wipe(sx + ((x - sx) * i) / steps, sy + ((y - sy) * i) / steps);
      at.x = x;
      at.y = y;
    };
    const down = (e: KeyboardEvent) => {
      if (/^(Arrow|Key[WASD])/.test(e.code)) {
        e.preventDefault();
        keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dx = Number(keys.has("ArrowRight") || keys.has("KeyD")) - Number(keys.has("ArrowLeft") || keys.has("KeyA"));
      const dy = Number(keys.has("ArrowDown") || keys.has("KeyS")) - Number(keys.has("ArrowUp") || keys.has("KeyW"));
      if ((dx || dy) && live) {
        at.x = Math.max(90, Math.min(550, at.x + dx * 430 * dt));
        at.y = Math.max(60, Math.min(330, at.y + dy * 430 * dt));
        wipe(at.x, at.y);
      }
      frame = requestAnimationFrame(tick);
    });
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", move);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [kind, round, rounds]);

  return (
    <>
      {kind === "mirror" && (
        <div className="absolute overflow-hidden" style={{ left: "15.8%", top: "21.6%", width: "68.4%", height: "62%", background: "linear-gradient(120deg,#cfd6c8,#eef0e2 45%,#c9cfc0)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portrait} alt="Your reflection" className="absolute bottom-0 left-1/2 h-[104%] max-w-none -translate-x-1/2 -scale-x-100" />
        </div>
      )}
      <canvas ref={base} width={SW} height={SH} className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas ref={dirt} width={SW} height={SH} className="absolute inset-0 h-full w-full cursor-none" />
      <div ref={tool} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: "16%" }}>
        <Sprite name={kind === "dishes" ? "sponge" : "towel"} size={74} />
      </div>
      <Progress value={(round + share) / rounds} />
    </>
  );
}
