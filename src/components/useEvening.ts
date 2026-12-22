"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prepareAnswers } from "@/game/ai";
import * as audio from "@/game/audio";
import type { Plan } from "@/game/content";
import {
  CLIMB, EVENING_MINUTES, act, arrive, bossPhase, cameBack, createGame, hash, lure, nightfall, notNow, pressDuel, shake, skyTime, stopDuel, toggleTorch, update, type Dir, type Game, type Phase,
} from "@/game/engine";
import { loadDeepArt, newLook, openHouse, type Inside, type Look, type ViewKind } from "@/game/first";
import { over, resetHands } from "@/game/first/overlay";
import { render, resetCamera, type Art } from "@/game/render";
import * as storage from "@/game/storage";
import { factsOf, hudOf, type Hud } from "./hud";
import { STAIRS, onGrass, roomAt, upstairs } from "@/game/world";
import { voiceOf, type Run } from "./types";

type Stick = { id?: number; x: number; y: number; dx: number; dy: number; mouse: boolean };
const ARROWS: Record<string, Dir> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};

/** Runs one evening: input, rules, picture, sound. React only hears about it eleven times a second. */
export function useEvening(run: Run, plan: Plan, art: Art) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** The house from inside is drawn on its own canvas, under the one with the signs. */
  const deep = useRef<HTMLCanvasElement>(null);
  const look = useRef<Look>(newLook(storage.load().view));
  const swap = useRef<{ to: ViewKind; t: number } | null>(null);
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const [view, setView] = useState<ViewKind>(() => storage.load().view);
  const game = useRef<Game | null>(null);
  const keys = useRef(new Set<string>());
  const stick = useRef<Stick | null>(null);
  const holding = useRef(false);
  const pausedRef = useRef(false);
  const touchRef = useRef(false);
  const [hud, setHud] = useState<Hud | null>(null);
  const [touch, setTouch] = useState(false);
  const [paused, setPausedState] = useState(false);
  const [map, setMapState] = useState<Game | null>(null);
  const mapRef = useRef(false);
  const voice = voiceOf(run.hero);

  const setPaused = useCallback((v: boolean) => {
    pausedRef.current = v;
    setPausedState(v);
  }, []);
  /** The map stops the evening, like a pause. */
  const openMap = useCallback((v: boolean) => {
    const g = game.current;
    if (!g || (v && (g.phase !== "play" || !!g.duel || !!g.grab || !!g.trance || pausedRef.current))) return;
    mapRef.current = pausedRef.current = v;
    keys.current.clear();
    stick.current = null;
    holding.current = false;
    setMapState(v ? g : null);
    void audio.play("map-open");
  }, []);
  const change = useCallback((f: (g: Game) => void) => {
    const g = game.current;
    if (!g) return;
    f(g);
    setHud(hudOf(g));
  }, []);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const g = createGame({ mode: run.mode, night: run.night, left: run.left, seed: hash(`${run.seed}:${run.night}`), hero: run.hero, plan, drive: true });
    game.current = g;
    // Handy while building: lets a test look at the evening from the console.
    if (process.env.NODE_ENV === "development") Object.assign(window, { __game: g, __look: look });
    resetCamera();
    resetHands();
    look.current = newLook(look.current.kind);
    let inside: Inside | null = null, hands: HTMLImageElement | null = null, gone = false;
    // The top view starts at once. The inside gets ready behind it.
    const open = () => loadDeepArt(run.hero).then((d) => {
      if (gone || !deep.current) return;
      inside = houses.get(deep.current) ?? openHouse(deep.current, art, d, run.hero);
      if (inside) houses.set(deep.current, inside);
      hands = d.hands;
    }).catch(() => undefined);
    // The evening waits behind a closed curtain until the house is there. Without a graphics chip it is drawn flat.
    let settled = false, lastFoot = 0;
    void open().then(() => (settled = true));
    let frame = 0, last = performance.now(), hudAt = 0, ringing = false, lastPhase: Phase = "play", pad = [false, false, false, false, false, false, false];
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = keys.current, on = (...codes: string[]) => codes.some((c) => k.has(c));
      let dx = Number(on("KeyD", "ArrowRight")) - Number(on("KeyA", "ArrowLeft")), dy = Number(on("KeyS", "ArrowDown")) - Number(on("KeyW", "ArrowUp"));
      if (stick.current) ({ dx, dy } = stick.current);
      const l = look.current, walk = l.kind !== "top" && !!inside;
      if (walk && !g.duel && g.phase !== "drive") {
        // From inside, the arrow keys turn your head and A and D step sideways.
        l.yaw += (Number(on("ArrowRight")) - Number(on("ArrowLeft"))) * dt * 2.7;
        if (!stick.current) dx = Number(on("KeyD")) - Number(on("KeyA"));
      }
      let hold = k.has("KeyE") || holding.current;
      const joy = navigator.getGamepads?.().find((p) => p?.connected);
      if (joy) {
        if (Math.hypot(joy.axes[0], joy.axes[1]) > 0.25) [dx, dy] = [joy.axes[0], joy.axes[1]];
        if (walk && Math.abs(joy.axes[2] ?? 0) > 0.18) l.yaw += joy.axes[2] * dt * 3;
        if (walk && Math.abs(joy.axes[3] ?? 0) > 0.18) l.pitch = Math.max(-0.6, Math.min(0.55, l.pitch - joy.axes[3] * dt * 1.8));
        const b = [0, 1, 2, 12, 13, 14, 15].map((i) => !!joy.buttons[i]?.pressed), hit = (i: number) => b[i] && !pad[i];
        if (hit(0)) act(g);
        if (hit(1)) notNow(g);
        if (hit(2)) shake(g);
        (["up", "down", "left", "right"] as Dir[]).forEach((d, i) => hit(3 + i) && pressDuel(g, d));
        hold ||= b[0];
        pad = b;
      }
      if (g.phase === "drive") {
        // From above you point where you want to go. From behind you hold a steering wheel.
        if (!walk && Math.hypot(dx, dy) > 0.2) {
          const off = Math.atan2(dy, dx) - g.car.a, rel = Math.atan2(Math.sin(off), Math.cos(off));
          [dx, dy] = [Math.max(-1, Math.min(1, rel * 2.4)), -Math.min(1, Math.hypot(dx, dy)) * (Math.abs(rel) > 1.2 ? 0.45 : 1)];
        }
      } else if (!walk && inside && Math.hypot(dx, dy) > 0.2) {
        const to = Math.atan2(dy, dx);
        l.heading += Math.atan2(Math.sin(to - l.heading), Math.cos(to - l.heading)) * Math.min(1, dt * 12);
      }
      if (walk && g.phase !== "drive") {
        const f = -dy, s = dx, cos = Math.cos(l.yaw), sin = Math.sin(l.yaw);
        [dx, dy] = [cos * f - sin * s, sin * f + cos * s];
        if (Math.hypot(dx, dy) > 0.2) {
          const to = Math.atan2(dy, dx);
          l.heading += Math.atan2(Math.sin(to - l.heading), Math.cos(to - l.heading)) * Math.min(1, dt * 12);
          if (l.kind === "behind" && !finger.current && !g.duel && !g.trance) {
            // The camera stays behind your head by itself. Walking towards it does not spin the room.
            const rel = Math.atan2(Math.sin(to - l.yaw), Math.cos(to - l.yaw));
            if (Math.abs(rel) < 2.2) l.yaw += rel * Math.min(1, dt * 1.3);
            l.pitch += (-0.04 - l.pitch) * Math.min(1, dt * 2.5);
          }
        }
      }
      const high = upstairs(g.player);
      if (!pausedRef.current && settled) update(g, dt, { dx, dy, act: hold });
      if (high !== upstairs(g.player)) {
        // Off the stairs, looking away from them.
        l.heading = STAIRS[Number(!high)].heading;
        l.yaw = l.heading;
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      const sight = { width: w, height: h, dpr, touch: touchRef.current }, moving = pausedRef.current ? 0 : dt, change = swap.current;
      if (change) {
        change.t += dt / 0.55;
        if (change.t >= 0.5 && l.kind !== change.to && (change.to === "top" || inside)) l.kind = change.to;
        // Still loading: keep the curtain closed.
        if (change.t > 0.5 && l.kind !== change.to) change.t = 0.5;
        if (change.t >= 1) swap.current = null;
      }
      if (w && h) {
        if (!settled) waiting(ctx, sight, now);
        else if (inside && hands) over(ctx, art, hands, g, inside.draw(g, l, sight, moving), l, sight, moving);
        else render(ctx, g, art, sight, moving);
        if (change) curtain(ctx, sight, Math.abs(change.t * 2 - 1));
        else if (g.climb > 0) curtain(ctx, sight, Math.abs((g.climb / CLIMB) * 2 - 1));
      }
      if (document.pointerLockElement && (g.phase !== "play" || pausedRef.current || l.kind !== "eyes")) document.exitPointerLock();
      for (const s of g.sounds.splice(0)) void audio.play(s, side(g, l, s));
      // One soft step for every half swing of the legs.
      const foot = Math.floor(g.player.step / Math.PI);
      if (g.player.walking && foot !== lastFoot) void audio.play(surface(g));
      lastFoot = foot;
      if (g.ring > 0 && !ringing) prepareAnswers(factsOf(g));
      ringing = g.ring > 0;
      if (g.phase !== lastPhase) {
        if (g.phase === "call") void audio.play("ring");
        if (g.phase === "over") void audio.play("boss-laugh");
        if (g.phase === "send") void audio.play("good");
        if (g.phase !== "play") {
          keys.current.clear();
          stick.current = null;
          holding.current = false;
        }
        lastPhase = g.phase;
        hudAt = 0;
      }
      mix(g, pausedRef.current, l);
      if (now - hudAt > 90) {
        hudAt = now;
        setHud(hudOf(g));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      gone = true;
      game.current = null;
      audio.silence();
    };
  }, [run, plan, art, voice]);

  const cycle = useCallback((to?: ViewKind) => {
    const order: ViewKind[] = ["top", "behind", "eyes"], now = swap.current?.to ?? look.current.kind, next = to ?? order[(order.indexOf(now) + 1) % 3];
    swap.current = { to: next, t: 0 };
    setView(next);
    storage.update({ view: next });
    void audio.play("notnow");
  }, []);

  // With a captured mouse you look around, and a click is the action button.
  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      look.current.yaw += e.movementX * 0.0025;
      look.current.pitch = Math.max(-0.6, Math.min(0.55, look.current.pitch - e.movementY * 0.0021));
    };
    const down = () => {
      if (!document.pointerLockElement) return;
      holding.current = true;
      change(act);
    };
    const up = () => (holding.current = false);
    document.addEventListener("mousemove", move);
    document.addEventListener("mousedown", down);
    document.addEventListener("mouseup", up);
    return () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mousedown", down);
      document.removeEventListener("mouseup", up);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [change]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = game.current;
      if (!g || e.ctrlKey || e.metaKey || e.altKey || (g.phase !== "play" && g.phase !== "drive")) return;
      if (g.phase === "drive" && !e.repeat && (e.code === "KeyE" || e.code === "Enter")) return change(arrive);
      if (g.phase === "drive" && /^Key[RFM]|Space/.test(e.code)) return e.preventDefault();
      if (mapRef.current || e.code === "KeyM") {
        if (e.repeat || !/^(KeyM|Escape|KeyP)$/.test(e.code)) return;
        return openMap(!mapRef.current);
      }
      if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) return g.duel ? change(stopDuel) : setPaused(!pausedRef.current);
      if (pausedRef.current) return;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      if (e.target instanceof HTMLButtonElement) e.target.blur();
      const dir = ARROWS[e.code];
      if (g.duel && dir) {
        if (!e.repeat) change((s) => pressDuel(s, dir));
        return;
      }
      keys.current.add(e.code);
      if (e.repeat) return;
      if (e.code === "KeyE" || e.code === "Enter") change(act);
      if (e.code === "KeyR") change(shake);
      if (e.code === "KeyV") cycle();
      if (e.code === "KeyF") change(toggleTorch);
      if (e.code === "Space") change(g.grab ? shake : notNow);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => {
      keys.current.clear();
      stick.current = null;
      holding.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [change, cycle, openMap, setPaused]);

  // Leaving the tab is a real distraction, and this game takes those personally.
  useEffect(() => {
    let left = 0, nag = 0;
    const title = document.title, calls = ["Where did you go?", "(1) He misses you", "Was it a real message?", "I can see you"];
    const see = () => {
      const g = game.current;
      if (document.hidden) {
        left = Date.now();
        audio.suspend(true);
        let i = 0;
        document.title = calls[0];
        nag = window.setInterval(() => (document.title = calls[++i % calls.length]), 1600);
      } else {
        clearInterval(nag);
        document.title = title;
        audio.suspend(false);
        if (g && left && !pausedRef.current) change((s) => cameBack(s, (Date.now() - left) / 1000));
        left = 0;
      }
    };
    document.addEventListener("visibilitychange", see);
    return () => {
      clearInterval(nag);
      document.title = title;
      document.removeEventListener("visibilitychange", see);
    };
  }, [change]);

  const release = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (finger.current?.id === e.pointerId) finger.current = null;
    else stick.current = null;
  };
  /** Drag anywhere to walk. With a mouse, hold to walk towards the pointer. */
  const pointer = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const mouse = e.pointerType === "mouse";
      if (!mouse && !touchRef.current) {
        touchRef.current = true;
        setTouch(true);
      }
      if (look.current.kind === "behind" && mouse) {
        // No captured mouse here: drag if you want to look around, let go and the camera comes back.
        e.currentTarget.setPointerCapture(e.pointerId);
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      if (look.current.kind !== "top" && mouse) {
        // The browser may say no. Then holding the button turns your head instead.
        try {
          void Promise.resolve(e.currentTarget.requestPointerLock()).catch(() => undefined);
        } catch {}
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      if (look.current.kind !== "top" && e.clientX > innerWidth * 0.45) {
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      stick.current = { id: e.pointerId, x: mouse ? innerWidth / 2 : e.clientX, y: mouse ? innerHeight / 2 : e.clientY, dx: 0, dy: 0, mouse };
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const s = stick.current, f = finger.current;
      if (f && f.id === e.pointerId && !document.pointerLockElement) {
        look.current.yaw += (e.clientX - f.x) * 0.0062;
        look.current.pitch = Math.max(-0.6, Math.min(0.55, look.current.pitch - (e.clientY - f.y) * 0.0045));
        f.x = e.clientX;
        f.y = e.clientY;
        return;
      }
      if (!s || (s.id !== undefined && s.id !== e.pointerId)) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y, len = Math.hypot(dx, dy), dead = s.mouse ? 34 : 10;
      s.dx = len > dead ? dx / len : 0;
      s.dy = len > dead ? dy / len : 0;
    },
    onPointerUp: release,
    onPointerCancel: release,
  };
  const hold = useCallback((v: boolean) => (holding.current = v), []);
  return { canvas, deep, view, cycle, game, hud, touch, paused, setPaused, map, openMap, change, pointer, hold, voice };
}

/** React runs effects twice while developing, and a canvas can only be opened once. */
const houses = new WeakMap<HTMLCanvasElement, Inside>();

/** Three dots, while the furniture is carried in. */
function waiting(c: CanvasRenderingContext2D, v: { width: number; height: number; dpr: number }, now: number) {
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.fillStyle = "#0C1514";
  c.fillRect(0, 0, v.width, v.height);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = `rgba(255,180,94,${0.35 + 0.65 * Math.max(0, Math.sin(now / 260 - i * 0.7))})`;
    c.beginPath();
    c.arc(v.width / 2 + (i - 1) * 26, v.height / 2, 7, 0, Math.PI * 2);
    c.fill();
  }
}

/** An iris closes over one view and opens on the other. */
function curtain(c: CanvasRenderingContext2D, v: { width: number; height: number; dpr: number }, open: number) {
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.fillStyle = "#1C1915";
  c.beginPath();
  c.rect(0, 0, v.width, v.height);
  c.arc(v.width / 2, v.height / 2, Math.hypot(v.width, v.height) * 0.52 * open * open, 0, Math.PI * 2, true);
  c.fill();
}

/** What is under your shoes. */
function surface(g: Game): string {
  const { x, y } = g.player, room = roomAt(x, y);
  if (upstairs(g.player)) return "step";
  if (onGrass(x, y)) return "step-grass";
  if (/^(Kitchen|Bathroom)$/.test(room)) return "step-tile";
  return /^(Garage|Driveway|Sidewalk|Street|Front yard|Across the street)$/.test(room) ? "step-stone" : "step";
}

/** Left ear or right ear: where something is, seen from where you look. */
function ear(g: Game, l: Look, x: number, y: number): number {
  const p = g.player;
  return l.kind === "top" ? Math.max(-0.8, Math.min(0.8, (x - p.x) / 700)) : Math.sin(Math.atan2(y - p.y, x - p.x) - l.yaw) * 0.8;
}
function side(g: Game, l: Look, name: string): number {
  if (name.startsWith("boss-")) return ear(g, l, g.boss.x, g.boss.y);
  const at = name.startsWith("lure-") || /^(tv|fridge|mirror)$/.test(name) ? g.lures.find((q) => q.spoke && lure(q.id).voice === name) : undefined;
  return at ? ear(g, l, lure(at.id).bx, lure(at.id).by) : 0;
}

/** Everything that hums, crackles, breathes and plays, as loud as it is near. */
function mix(g: Game, paused: boolean, l: Look) {
  const live = g.phase !== "over" && !paused, driving = live && g.phase === "drive", hurry = (g.time > EVENING_MINUTES * 0.86 && g.mode !== "chill") || bossPhase(g) === 3, playing = live && g.phase === "play", p = g.player, b = g.boss, late = nightfall(skyTime(g));
  const near = (x: number, y: number, r: number) => (live && upstairs(p) === upstairs({ y }) ? Math.max(0, 1 - Math.hypot(x - p.x, y - p.y) / r) ** 1.5 : 0);
  audio.loop("music", !live || driving ? 0.07 : hurry ? 0 : playing ? 0.2 : 0.12);
  audio.loop("hurry", live && hurry ? 0.24 : 0);
  audio.loop("mower", playing && g.task?.id === "mow" ? (p.walking ? 0.26 : 0.16) : 0);
  audio.loop("vacuum", playing && g.task?.id === "vacuum" ? 0.2 : 0);
  const out = /^(Garden|Driveway|Sidewalk|Street|Front yard|Across the street|Balcony|)$/.test(roomAt(p.x, p.y));
  audio.loop("outside", live ? (out ? 0.3 : 0.05) * (0.45 + 0.55 * late) : 0);
  audio.loop("night", live && !out ? 0.12 * late : 0);
  audio.loop("kitchen-room", g.power > 0 ? 0 : near(1840, 860, 430) * 0.4, ear(g, l, 1840, 800));
  const tv = g.lures.find((q) => q.id === "tv");
  audio.loop("tv-room", (g.trance?.id === "tv" ? 0.5 : (tv?.awake ?? 0) * 0.3) * (live ? 1 : 0), ear(g, l, 1090, 770));
  audio.loop("grill-fire", g.choresDone.includes("grill") ? 0 : near(562, 430, 430) * 0.5, ear(g, l, 562, 430));
  audio.loop("boss-breath", b.hp > 0 && b.drop <= 0 && !g.duel ? near(b.x, b.y, 420) * 0.5 : 0, ear(g, l, b.x, b.y));
  // One engine for the whole street: yours, or the car that is closest.
  if (driving) audio.loop("car-engine", g.car.parking > 0 ? 0.1 : 0.24 + Math.abs(g.car.v) * 0.0006, 0, 0.72 + Math.abs(g.car.v) * 0.0021);
  else {
    const c = g.cars.reduce<Game["cars"][number] | null>((a, q) => (!a || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? q : a), null);
    audio.loop("car-engine", c ? near(c.x, c.y, 900) * (out ? 0.4 : 0.12) : 0, c ? ear(g, l, c.x, c.y) : 0, c ? 0.75 + c.v * 0.0014 : 1);
  }
}
