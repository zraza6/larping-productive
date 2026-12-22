"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EVENINGS, type Quest } from "@/game/content";
import {
  H, MAX_DEBT, W, answerQuest, clockLabel, createGame, hash, notNow, openSpot, resolveCall, score, stepName, update,
  type Game as GameState, type Phase,
} from "@/game/engine";
import { judgeLocally, type Facts, type Verdict } from "@/game/judge";
import { render } from "@/game/render";
import { load, recordScore, rememberExcuse, serverSave, subscribe } from "@/game/storage";

type Mode = "daily" | "endless";
type Run = { mode: Mode; night: number; debt: number; total: number; seed: string };
type Hud = {
  phase: Phase; clock: string; feels: number; done: number; steps: number; message: string;
  ready: boolean; quest: Quest | null; step: string; larps: string[]; hits: number; refused: number;
};
type Result = { verdict: Verdict; score: number; best: boolean; finished: boolean; left: number };

const today = () => new Date().toISOString().slice(0, 10);

function hudOf(g: GameState): Hud {
  return {
    phase: g.phase, clock: clockLabel(g.time), feels: Math.round(g.feels), done: g.done, steps: g.steps,
    message: g.messageFor > 0 ? g.message : "", ready: g.pulseCooldown === 0,
    quest: g.spots[g.activeSpot]?.quest ?? null, step: stepName(g),
    larps: [...g.larps], hits: g.hits, refused: g.refused,
  };
}

export default function Game() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<GameState | null>(null);
  const keys = useRef(new Set<string>());
  const drag = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const holding = useRef(false);
  const touch = useRef(false);

  const save = useSyncExternalStore(subscribe, load, serverSave);
  const [run, setRun] = useState<Run | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  const start = useCallback((next: Run) => {
    const pick = next.mode === "daily" ? hash(next.seed) : hash(next.seed) + next.night - 1;
    const evening = EVENINGS[pick % EVENINGS.length];
    const g = createGame(evening, hash(`${next.seed}:${next.night}`), next.night, next.debt);
    game.current = g;
    keys.current.clear();
    holding.current = false;
    drag.current = null;
    setRun(next);
    setHud(hudOf(g));
    setText("");
    setVerdict(null);
    setResult(null);
    setCopied(false);
  }, []);

  const act = useCallback((change: (g: GameState) => void) => {
    const g = game.current;
    if (!g) return;
    change(g);
    setHud(hudOf(g));
  }, []);

  // Game loop
  useEffect(() => {
    if (!run) return;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let frame = 0;
    let last = performance.now();
    let hudAt = 0;
    const tick = (now: number) => {
      const g = game.current;
      if (g) {
        const dt = Math.min(0.05, (now - last) / 1000);
        const k = keys.current;
        const on = (...codes: string[]) => codes.some((code) => k.has(code));
        let dx = Number(on("KeyD", "ArrowRight")) - Number(on("KeyA", "ArrowLeft"));
        let dy = Number(on("KeyS", "ArrowDown")) - Number(on("KeyW", "ArrowUp"));
        if (drag.current) {
          dx = drag.current.dx;
          dy = drag.current.dy;
        }
        const before = g.phase;
        update(g, dt, { dx, dy, work: k.has("KeyE") || holding.current });
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.round(el.clientWidth * dpr);
        if (el.width !== width) {
          el.width = width;
          el.height = Math.round((width * H) / W);
        }
        ctx.setTransform(el.width / W, 0, 0, el.width / W, 0, 0);
        render(ctx, g, touch.current);
        if (g.phase !== before || now - hudAt > 100) {
          hudAt = now;
          setHud(hudOf(g));
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = game.current;
      if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLTextAreaElement) return;
      if (g.phase === "quest" && !e.repeat) {
        if (e.code === "Digit1") act((s) => answerQuest(s, true));
        if (e.code === "Digit2" || e.code === "Escape") act((s) => answerQuest(s, false));
        return;
      }
      if (g.phase !== "play") return;
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      keys.current.add(e.code);
      if (e.repeat) return;
      if (e.code === "KeyE") act(openSpot);
      if (e.code === "Space") act(notNow);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const clear = () => {
      keys.current.clear();
      holding.current = false;
      drag.current = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [act]);

  // A dialog swallows key releases, so never leave one stuck.
  const phase = hud?.phase;
  useEffect(() => {
    if (phase !== "play") {
      keys.current.clear();
      holding.current = false;
      drag.current = null;
    }
  }, [phase]);

  const answer = () => {
    const g = game.current;
    const said = text.trim();
    if (!g || !run || !said) return;
    const facts: Facts = {
      project: g.evening.project, done: g.done, steps: g.steps, larps: g.larps, hits: g.hits,
      finished: g.done >= g.steps, nextStep: stepName(g),
    };
    const v = judgeLocally(said, facts, load().excuses);
    rememberExcuse(said);
    setText("");
    if (g.phase === "call") {
      setVerdict(v);
      return;
    }
    const points = score(g, v.legit);
    const total = run.total + points;
    const best = recordScore(run.mode === "daily" ? `daily:${run.seed}` : "endless", total);
    setResult({ verdict: v, score: points, best, finished: facts.finished, left: g.steps - g.done });
  };

  const hangUp = () => {
    if (!verdict) return;
    act((g) => resolveCall(g, verdict.legit));
    setVerdict(null);
  };

  const share = async () => {
    if (!run || !result) return;
    const name = run.mode === "daily" ? `Daily ${run.seed}` : `Endless, night ${run.night}`;
    const line = `LARPing Productive | ${name}\n${result.verdict.legit ? "LEGIT" : "LARP"}: ${run.total + result.score} points\n${location.origin}`;
    try {
      await navigator.clipboard.writeText(line);
      setCopied(true);
    } catch {}
  };

  if (!run || !hud) {
    const day = save.best;
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center gap-8 px-6 py-10">
        <header>
          <h1 className="font-display text-5xl leading-tight font-bold text-cream sm:text-7xl">LARPing Productive</h1>
          <p className="mt-5 max-w-xl text-lg text-parchment">
            It is 19:00. The project is due in the morning. Your room is full of things that feel like work.
            Find out which ones are.
          </p>
        </header>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-gold" onClick={() => start({ mode: "daily", night: 1, debt: 0, total: 0, seed: today() })}>
            Play today&apos;s evening
          </button>
          <button
            className="btn btn-line"
            onClick={() => start({ mode: "endless", night: 1, debt: 0, total: 0, seed: `endless-${Math.random()}` })}
          >
            Endless nights
          </button>
        </div>
        <ul className="grid gap-x-8 gap-y-3 text-parchment sm:grid-cols-2">
          <li><kbd>WASD</kbd> or arrows to walk. On a phone, drag.</li>
          <li><kbd>E</kbd> to look at things. Hold it at the project to do one small step.</li>
          <li><kbd>Space</kbd> says &quot;Not now&quot; to nearby distractions.</li>
          <li>Feel too productive and Tomorrow You will call. Don&apos;t lie.</li>
        </ul>
        <p className="text-sm text-gold">
          {day.endless ? `Best endless run: ${day.endless}. ` : ""}For players 18+. Don&apos;t type personal information.
        </p>
      </main>
    );
  }

  const over = hud.phase === "over";
  const finished = hud.done >= hud.steps;
  const burnedOut = run.mode === "endless" && !!result && result.left > MAX_DEBT;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[min(64rem,calc((100dvh-11rem)*1.6))] min-w-[min(100%,20rem)] flex-col justify-center gap-3 px-3 py-3 select-none">
      <div className="grid grid-cols-[auto_1fr_1fr] items-end gap-4 text-parchment sm:gap-8">
        <div>
          <div className="font-display text-3xl font-bold text-cream tabular-nums">{hud.clock}</div>
          <div className="text-xs">{run.mode === "daily" ? "Daily" : `Night ${run.night}`}</div>
        </div>
        <Bar name="Feels productive" value={hud.feels} text={`${hud.feels}%`} color="bg-larp" />
        <Bar name="Actually done" value={(hud.done / hud.steps) * 100} text={`${hud.done}/${hud.steps}`} color="bg-legit" />
      </div>

      <div className="relative overflow-hidden rounded-lg">
        <canvas
          ref={canvas}
          className="block aspect-[960/600] w-full touch-none"
          aria-label="A room seen from above with a growing project monster in the middle"
          onPointerDown={(e) => {
            touch.current = e.pointerType === "touch";
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            const len = Math.hypot(dx, dy);
            d.dx = len > 8 ? dx / len : 0;
            d.dy = len > 8 ? dy / len : 0;
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />

        {hud.phase === "quest" && hud.quest && (
          <Dialog>
            <h2 className="font-display text-2xl font-bold">{hud.quest.title}</h2>
            <p className="mt-2 text-lg">{hud.quest.pitch}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-ink" onClick={() => act((g) => answerQuest(g, true))}>1. Do it</button>
              <button className="btn btn-paper" onClick={() => act((g) => answerQuest(g, false))}>2. Walk away</button>
            </div>
          </Dialog>
        )}

        {hud.phase === "call" && (
          <Dialog>
            <h2 className="font-display text-2xl font-bold">Tomorrow You is calling</h2>
            {verdict ? (
              <Reply verdict={verdict}>
                <button className="btn btn-ink" autoFocus onClick={hangUp}>Back to the room</button>
              </Reply>
            ) : (
              <Confess
                question={`"You feel great. I can tell. So what have you really done for ${projectOf(run)}?"`}
                text={text} setText={setText} answer={answer}
              />
            )}
          </Dialog>
        )}

        {over && (
          <Dialog>
            {!result ? (
              <>
                <h2 className="font-display text-2xl font-bold">{finished ? "It is done." : "Midnight."}</h2>
                <p className="mt-1">
                  {finished
                    ? "Tomorrow You wakes up, checks the desk, and checks it again."
                    : `${hud.steps - hud.done} steps are still there. Tomorrow You wakes up to them.`}
                </p>
                <Confess question={`"Tell me honestly. What did you do last night?"`} text={text} setText={setText} answer={answer} />
              </>
            ) : (
              <>
                <Reply verdict={result.verdict}>{null}</Reply>
                <p className="mt-4 font-display text-4xl font-bold tabular-nums">
                  {run.total + result.score}
                  <span className="ml-3 font-sans text-base font-semibold">{result.best ? "points, a new best" : "points"}</span>
                </p>
                <p className="mt-1 text-sm">
                  {hud.done}/{hud.steps} real steps, {hud.refused} larps refused, {hud.larps.length} fallen for, {hud.hits} interruptions.
                </p>
                {burnedOut && <p className="mt-2 font-semibold text-larp">Too much left over. The room is full and the run ends here.</p>}
                <div className="mt-4 flex flex-wrap gap-3">
                  {run.mode === "endless" && !burnedOut ? (
                    <button
                      className="btn btn-ink"
                      onClick={() => start({ ...run, night: run.night + 1, debt: result.left, total: run.total + result.score })}
                    >
                      {result.left > 0 ? `Next night, with ${result.left} left over` : "Next night"}
                    </button>
                  ) : (
                    <button
                      className="btn btn-ink"
                      onClick={() =>
                        start(run.mode === "daily" ? run : { mode: "endless", night: 1, debt: 0, total: 0, seed: `endless-${Math.random()}` })
                      }
                    >
                      One more try
                    </button>
                  )}
                  <button className="btn btn-paper" onClick={share}>{copied ? "Copied" : "Copy result"}</button>
                  <button className="btn btn-paper" onClick={() => { game.current = null; setRun(null); }}>Menu</button>
                </div>
              </>
            )}
          </Dialog>
        )}
      </div>

      <div className="flex min-h-14 flex-col justify-between gap-3 text-parchment sm:flex-row sm:items-center sm:gap-4">
        <p aria-live="polite" className="min-h-12 sm:min-h-0">{hud.message || `Next small step: ${hud.step}`}</p>
        <div className="flex shrink-0 gap-2 *:flex-1 max-sm:*:min-h-14">
          <button className="btn btn-line" disabled={!hud.ready} onClick={() => act(notNow)}>Not now</button>
          <button
            className="btn btn-gold touch-none"
            onPointerDown={() => { holding.current = true; act(openSpot); }}
            onPointerUp={() => (holding.current = false)}
            onPointerLeave={() => (holding.current = false)}
            onPointerCancel={() => (holding.current = false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            Do it
          </button>
        </div>
      </div>
    </main>
  );
}

function projectOf(run: Run): string {
  const pick = run.mode === "daily" ? hash(run.seed) : hash(run.seed) + run.night - 1;
  return EVENINGS[pick % EVENINGS.length].project;
}

function Bar({ name, value, text, color }: { name: string; value: number; text: string; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2 text-sm font-semibold"><span>{name}</span><span className="tabular-nums">{text}</span></div>
      <div className="h-3 overflow-hidden rounded-full bg-parchment/20">
        <div className={`h-full rounded-full transition-[width] duration-200 ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Dialog({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 grid place-items-center overflow-y-auto bg-night/60 p-3 sm:absolute">
      <div role="dialog" aria-modal="true" className="w-full max-w-lg rounded-lg bg-cream p-5 text-ink sm:p-6">{children}</div>
    </div>
  );
}

function Confess({ question, text, setText, answer }: {
  question: string; text: string; setText: (v: string) => void; answer: () => void;
}) {
  return (
    <form className="mt-3" onSubmit={(e) => { e.preventDefault(); answer(); }}>
      <label htmlFor="confess" className="text-lg">{question}</label>
      <textarea
        id="confess" autoFocus rows={3} maxLength={280} value={text}
        placeholder="I…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            answer();
          }
        }}
        className="mt-3 w-full resize-none rounded-md border-2 border-leather bg-white/50 p-3 select-text"
      />
      <button className="btn btn-ink mt-2" disabled={!text.trim()}>Say it</button>
    </form>
  );
}

function Reply({ verdict, children }: { verdict: Verdict; children: React.ReactNode }) {
  return (
    <div className="mt-3">
      <p className={`stamp ${verdict.legit ? "text-legit" : "text-larp"}`}>{verdict.legit ? "LEGIT" : "LARP"}</p>
      <p className="mt-3 mb-4 text-lg">&quot;{verdict.reply}&quot;</p>
      {children}
    </div>
  );
}
