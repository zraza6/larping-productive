"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prepareAnswers } from "@/game/ai";
import * as audio from "@/game/audio";
import type { Plan } from "@/game/content";
import {
  EVENING_MINUTES, act, bossPhase, cameBack, createGame, hash, notNow, pressDuel, shake, stopDuel, update, type Dir, type Game, type Phase,
} from "@/game/engine";
import { render, resetCamera, type Art } from "@/game/render";
import { factsOf, hudOf, type Hud } from "./hud";
import { voiceOf, type Run } from "./types";

type Stick = { x: number; y: number; dx: number; dy: number; mouse: boolean };
const ARROWS: Record<string, Dir> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};

/** Runs one evening: input, rules, picture, sound. React only hears about it eleven times a second. */
export function useEvening(run: Run, plan: Plan, art: Art) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const keys = useRef(new Set<string>());
  const stick = useRef<Stick | null>(null);
  const holding = useRef(false);
  const pausedRef = useRef(false);
  const touchRef = useRef(false);
  const [hud, setHud] = useState<Hud | null>(null);
  const [touch, setTouch] = useState(false);
  const [paused, setPausedState] = useState(false);
  const voice = voiceOf(run.hero);

  const setPaused = useCallback((v: boolean) => {
    pausedRef.current = v;
    setPausedState(v);
  }, []);
  const change = useCallback((f: (g: Game) => void) => {
    const g = game.current;
    if (!g) return;
    f(g);
    setHud(hudOf(g));
  }, []);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d", { alpha: false });
    if (!el || !ctx) return;
    const g = createGame({ mode: run.mode, night: run.night, left: run.left, seed: hash(`${run.seed}:${run.night}`), hero: run.hero, plan });
    game.current = g;
    // Handy while building: lets a test look at the evening from the console.
    if (process.env.NODE_ENV === "development") (window as unknown as { __game?: Game }).__game = g;
    resetCamera();
    let frame = 0, last = performance.now(), hudAt = 0, ringing = false, lastPhase: Phase = "play", pad = [false, false, false, false, false, false, false];
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = keys.current, on = (...codes: string[]) => codes.some((c) => k.has(c));
      let dx = Number(on("KeyD", "ArrowRight")) - Number(on("KeyA", "ArrowLeft")), dy = Number(on("KeyS", "ArrowDown")) - Number(on("KeyW", "ArrowUp"));
      if (stick.current) ({ dx, dy } = stick.current);
      let hold = k.has("KeyE") || holding.current;
      const joy = navigator.getGamepads?.().find((p) => p?.connected);
      if (joy) {
        if (Math.hypot(joy.axes[0], joy.axes[1]) > 0.25) [dx, dy] = [joy.axes[0], joy.axes[1]];
        const b = [0, 1, 2, 12, 13, 14, 15].map((i) => !!joy.buttons[i]?.pressed), hit = (i: number) => b[i] && !pad[i];
        if (hit(0)) act(g);
        if (hit(1)) notNow(g);
        if (hit(2)) shake(g);
        (["up", "down", "left", "right"] as Dir[]).forEach((d, i) => hit(3 + i) && pressDuel(g, d));
        hold ||= b[0];
        pad = b;
      }
      if (!pausedRef.current) update(g, dt, { dx, dy, act: hold });
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      if (w && h) render(ctx, g, art, { width: w, height: h, dpr, touch: touchRef.current }, pausedRef.current ? 0 : dt);
      for (const s of g.sounds.splice(0)) void audio.play(s);
      if (g.ring > 0 && !ringing) prepareAnswers(factsOf(g));
      ringing = g.ring > 0;
      if (g.phase !== lastPhase) {
        if (g.phase === "call") void audio.play(`call-${voice}`);
        if (g.phase === "over") void audio.play("boss-laugh");
        if (g.phase === "send") void audio.play(`win-${voice}`);
        if (g.phase !== "play") {
          keys.current.clear();
          stick.current = null;
          holding.current = false;
        }
        lastPhase = g.phase;
        hudAt = 0;
      }
      mix(g, pausedRef.current);
      if (now - hudAt > 90) {
        hudAt = now;
        setHud(hudOf(g));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      game.current = null;
      audio.silence();
    };
  }, [run, plan, art, voice]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = game.current;
      if (!g || e.ctrlKey || e.metaKey || e.altKey || g.phase !== "play") return;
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
  }, [change, setPaused]);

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

  /** Drag anywhere to walk. With a mouse, hold to walk towards the pointer. */
  const pointer = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const mouse = e.pointerType === "mouse";
      if (!mouse && !touchRef.current) {
        touchRef.current = true;
        setTouch(true);
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      stick.current = { x: mouse ? innerWidth / 2 : e.clientX, y: mouse ? innerHeight / 2 : e.clientY, dx: 0, dy: 0, mouse };
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const s = stick.current;
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y, len = Math.hypot(dx, dy), dead = s.mouse ? 34 : 10;
      s.dx = len > dead ? dx / len : 0;
      s.dy = len > dead ? dy / len : 0;
    },
    onPointerUp: () => (stick.current = null),
    onPointerCancel: () => (stick.current = null),
  };
  const hold = useCallback((v: boolean) => (holding.current = v), []);
  return { canvas, game, hud, touch, paused, setPaused, change, pointer, hold, voice };
}

function mix(g: Game, paused: boolean) {
  const live = g.phase !== "over" && !paused, hurry = (g.time > EVENING_MINUTES * 0.75 && g.mode !== "chill") || bossPhase(g) === 3, playing = live && g.phase === "play";
  audio.loop("music", !live ? 0.08 : hurry ? 0 : playing ? 0.3 : 0.16);
  audio.loop("hurry", live && hurry ? 0.32 : 0);
  audio.loop("night", Math.min(0.35, g.time / 420));
  audio.loop("mower", playing && g.task?.id === "mow" ? (g.player.walking ? 0.3 : 0.16) : 0);
  audio.loop("vacuum", playing && g.task?.id === "vacuum" ? 0.22 : 0);
}
