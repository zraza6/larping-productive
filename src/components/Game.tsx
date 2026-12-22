"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { askPlan, askTomorrow } from "@/game/ai";
import * as audio from "@/game/audio";
import { CHALLENGES, HEROES, PINGS, SPOTS, chore, type ChallengeId, type ChoreId, type HeroId, type Plan } from "@/game/content";
import {
  EVENING_MINUTES, MAX_DEBT, PULSE_COOLDOWN, act, actionLabel, answerAsk, answerMom, cameBack, clockLabel, createGame, finishChore, finished,
  hash, leaveMirror, leftover, lookInMirror, needsLeft, notNow, reflection, resolveCall, say, score, shake, stepName, tonight, update,
  type Game as GameState, type Mode, type Phase,
} from "@/game/engine";
import type { Facts, Verdict } from "@/game/judge";
import { DEFAULT_TASK } from "@/game/plan";
import { loadArt, render, resetCamera, type Art } from "@/game/render";
import * as storage from "@/game/storage";
import Menu from "./Menu";
import MiniGame from "./MiniGame";
import { Confess, Dialog, RealTimer, Reply, Sprite, Typed } from "./ui";

type Run = { mode: Mode; night: number; debt: number; total: number; seed: string; task: string; hero: HeroId };
type Screen =
  | { at: "menu" } | { at: "loading"; run: Run } | { at: "note"; run: Run; plan: Plan; art: Art; plays: number } | { at: "play"; run: Run; plan: Plan; art: Art };
type Hud = {
  phase: Phase; clock: string; time: number; feels: number; done: number; steps: number; step: string; message: string; room: string;
  needs: { id: ChoreId; state: "" | "done" | "missed" }[]; label: string; pulse: number; grabbed: number; presses: number; won: ChallengeId[];
  task: string; ask: GameState["ask"]; mini: ChoreId | null; grassReady: boolean; reflection: ReturnType<typeof reflection>;
};
type Result = { verdict: Verdict; score: number; best: boolean; finished: boolean; left: number; step: string; art: string };

const dailySeed = () => storage.today();
const freshSeed = () => `n${Math.random()}`;
const voiceOf = (hero: HeroId) => HEROES.find((h) => h.id === hero)!.voice;

function hudOf(g: GameState): Hud {
  return {
    phase: g.phase, clock: clockLabel(g.time), time: g.time, feels: Math.round(g.feels), done: g.done, steps: g.steps, step: finished(g) ? "" : stepName(g),
    message: g.messageFor > 0 ? g.message : "", room: g.roomFor > 0 ? g.room : "",
    needs: g.needs.map((id) => ({ id, state: g.missed.includes(id) ? "missed" : g.choresDone.includes(id) ? "done" : "" })),
    label: actionLabel(g), pulse: g.pulseCooldown, grabbed: g.grab ? g.grab.tier + 1 : 0, presses: g.grab?.presses ?? 0, won: [...g.won],
    task: g.task ? taskText(g) : "", ask: g.ask, mini: g.mini, grassReady: g.grassCooldown <= 0, reflection: reflection(g),
  };
}

function taskText(g: GameState): string {
  const t = g.task!;
  if (t.id === "mow") return `Lawn mowed: ${Math.min(100, Math.round((g.mowedCount / g.mowed.length / 0.72) * 100))}%`;
  if (t.id === "vacuum") return `Dust bunnies left: ${t.bunnies.length}`;
  if (t.id === "dog") return `Paw marks: ${t.stop}/3`;
  return "Trash to the bins";
}

export default function Game() {
  const save = useSyncExternalStore(storage.subscribe, storage.load, storage.serverSave);
  const day = useSyncExternalStore(storage.subscribe, storage.today, () => "");
  const [screen, setScreen] = useState<Screen>({ at: "menu" });
  const [timer, setTimer] = useState<string | null>(null);

  useEffect(() => audio.setMuted(save.muted), [save.muted]);

  const begin = useCallback(async (run: Run) => {
    audio.unlock();
    setScreen({ at: "loading", run });
    if (run.night === 1) void audio.play("intro");
    const needs = tonight(hash(`${run.seed}:${run.night}`)).needs;
    try {
      const [plan, art] = await Promise.all([askPlan(run.task || DEFAULT_TASK, needs), loadArt(run.hero), new Promise((r) => setTimeout(r, 1400))]);
      setScreen({ at: "note", run, plan, art, plays: storage.countPlay() });
    } catch {
      setScreen({ at: "menu" });
    }
  }, []);

  const start = (mode: Mode, task: string, hero: HeroId) => {
    storage.update({ task, hero });
    void begin({ mode, night: 1, debt: 0, total: 0, seed: mode === "daily" ? dailySeed() : freshSeed(), task, hero });
  };

  const menu = () => {
    audio.silence();
    setScreen({ at: "menu" });
  };

  return (
    <>
      {screen.at === "menu" && <Menu save={save} day={day} onStart={start} onTimer={setTimer} />}
      {screen.at === "loading" && (
        <main className="grid min-h-dvh place-items-center bg-night p-6 text-center text-cream">
          <div>
            <Sprite name="proj-smug" size={150} className="wiggle" />
            <p className="mt-5 font-display text-2xl font-bold">Tomorrow You is writing tonight&apos;s note</p>
            <p className="mt-2 text-parchment">Cutting &quot;{screen.run.task || DEFAULT_TASK}&quot; into eight small steps.</p>
          </div>
        </main>
      )}
      {screen.at === "note" && (
        <Note
          {...screen}
          onGo={() => setScreen({ at: "play", run: screen.run, plan: screen.plan, art: screen.art })}
          onTimer={() => { audio.silence(); setTimer(screen.plan.steps[0]); setScreen({ at: "menu" }); }}
        />
      )}
      {screen.at === "play" && (
        <Evening key={`${screen.run.seed}:${screen.run.night}:${screen.run.total}`} {...screen} save={save} onNext={(run) => void begin(run)} onMenu={menu} onTimer={setTimer} />
      )}
      {timer && (
        <RealTimer
          step={timer}
          onDone={() => {
            void audio.play("fanfare");
            const { promise, kept } = storage.load();
            storage.update({ kept: kept + 1, promise: promise ? { ...promise, kept: true } : null });
          }}
          onClose={() => setTimer(null)}
        />
      )}
    </>
  );
}

/** The note on the fridge: the only place that says what matters tonight. */
function Note({ run, plan, plays, onGo, onTimer }: { run: Run; plan: Plan; plays: number; onGo: () => void; onTimer: () => void }) {
  const night = tonight(hash(`${run.seed}:${run.night}`));
  const [warned, setWarned] = useState(plays < 3 || run.night > 1);
  const high = voiceOf(run.hero) === "f";
  if (!warned) {
    return (
      <main className="min-h-dvh bg-night">
        <Dialog label="A word from Tomorrow You">
          <Portrait src={`/art/tom-${run.hero}.webp`}>
            <h1 className="font-display text-2xl font-bold">Can we talk?</h1>
            <p className="mt-2 text-lg leading-snug">
              <Typed high={high} text={`This is evening number ${plays} today. You are playing a game about avoiding ${plan.project} instead of doing it. You see it too, right?`} />
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-larp" onClick={onTimer}>Fine. Two real minutes.</button>
              <button className="btn btn-paper" onClick={() => setWarned(true)}>One more try</button>
            </div>
          </Portrait>
        </Dialog>
      </main>
    );
  }
  return (
    <main className="min-h-dvh bg-night">
      <Dialog label="Tonight's note" wide>
        <div className="grid gap-5 sm:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{run.mode === "endless" ? `Night ${run.night}. ` : ""}Tonight, for real</h1>
            <p className="mt-1">Only these three chores matter. Everything else in the house is larp.</p>
            <ul className="mt-3 space-y-2">
              {night.needs.map((id) => <li key={id} className="sticky-note">{plan.clues[id] ?? chore(id).clue}</li>)}
            </ul>
            <p className="mt-3 text-sm">The clues don&apos;t name the chore. You know your own house.</p>
          </div>
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Sprite name="proj-look" size={54} />{plan.project}</h2>
            <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm">{plan.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            {run.debt > 0 && <p className="mt-2 font-semibold text-larp">Plus {run.debt} left over from last night.</p>}
            <h2 className="mt-4 font-semibold">Challenges</h2>
            <ul className="mt-1 space-y-1 text-sm">
              {night.challenges.map((id) => <li key={id} className="flex items-center gap-2"><Sprite name={CHALLENGES[id].icon} size={22} />{CHALLENGES[id].text}</li>)}
            </ul>
          </div>
        </div>
        <button className="btn btn-larp mt-5 w-full text-lg" autoFocus onClick={onGo}>Start the evening</button>
        <p className="mt-2 text-center text-xs opacity-70">{plan.source === "ai" ? "Planned by AI, just for you" : "Planned by house rules"}</p>
      </Dialog>
    </main>
  );
}

function Portrait({ src, children }: { src: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[11rem_1fr] sm:gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="mx-auto h-32 rounded-md bg-gold/50 object-cover object-top sm:h-auto sm:w-full sm:self-start" />
      <div>{children}</div>
    </div>
  );
}

function Evening({ run, plan, art, save, onNext, onMenu, onTimer }: {
  run: Run; plan: Plan; art: Art; save: storage.Save; onNext: (run: Run) => void; onMenu: () => void; onTimer: (step: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<GameState | null>(null);
  const keys = useRef(new Set<string>());
  const stick = useRef<{ x: number; y: number; dx: number; dy: number; mouse: boolean } | null>(null);
  const holding = useRef(false);
  const pausedRef = useRef(false);
  const [hud, setHud] = useState<Hud | null>(null);
  const [touch, setTouch] = useState(false);
  const touchRef = useRef(false);
  const [paused, setPausedState] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const voice = voiceOf(run.hero);

  const setPaused = useCallback((v: boolean) => {
    pausedRef.current = v;
    setPausedState(v);
  }, []);
  const change = useCallback((f: (g: GameState) => void) => {
    const g = game.current;
    if (!g) return;
    f(g);
    setHud(hudOf(g));
  }, []);

  // The loop
  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d", { alpha: false });
    if (!el || !ctx) return;
    const seed = hash(`${run.seed}:${run.night}`);
    const g = createGame({ mode: run.mode, night: run.night, debt: run.debt, seed, hero: run.hero, plan });
    game.current = g;
    // Handy while building: lets a test look at the evening from the console.
    if (process.env.NODE_ENV === "development") (window as unknown as { __game?: GameState }).__game = g;
    resetCamera();
    say(g, "Your desk is up the hall, on the right. The project is already sitting there.", 7);
    let frame = 0, last = performance.now(), hudAt = 0, lastPhase: Phase = "play", padA = false, padB = false, padX = false;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = keys.current, on = (...codes: string[]) => codes.some((c) => k.has(c));
      let dx = Number(on("KeyD", "ArrowRight")) - Number(on("KeyA", "ArrowLeft")), dy = Number(on("KeyS", "ArrowDown")) - Number(on("KeyW", "ArrowUp"));
      if (stick.current) ({ dx, dy } = stick.current);
      let hold = k.has("KeyE") || holding.current;
      const pad = navigator.getGamepads?.().find((p) => p?.connected);
      if (pad) {
        if (Math.hypot(pad.axes[0], pad.axes[1]) > 0.25) [dx, dy] = [pad.axes[0], pad.axes[1]];
        const [a, b, , x] = [pad.buttons[0]?.pressed, pad.buttons[1]?.pressed, 0, pad.buttons[2]?.pressed];
        if (a && !padA) act(g);
        if (b && !padB) notNow(g);
        if (x && !padX) shake(g);
        [padA, padB, padX] = [!!a, !!b, !!x];
        hold ||= !!a;
      }
      if (!pausedRef.current) update(g, dt, { dx, dy, act: hold });
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      render(ctx, g, art, { width: w, height: h, dpr, touch: touchRef.current }, dt);
      for (const s of g.sounds.splice(0)) if (s) void audio.play(s);
      if (g.phase !== lastPhase) {
        if (g.phase === "call") void audio.play(`call-${voice}`);
        if (g.phase === "over") void audio.play(finished(g) && !needsLeft(g).length ? `win-${voice}` : `final-${voice}`);
        if (g.phase !== "play") {
          keys.current.clear();
          stick.current = null;
          holding.current = false;
        }
        lastPhase = g.phase;
        hudAt = 0;
      }
      const live = g.phase !== "over" && !pausedRef.current, late = g.time > EVENING_MINUTES * 0.75 && g.mode !== "chill";
      audio.loop("music", !live ? 0.1 : late ? 0 : g.phase === "play" ? 0.3 : 0.16);
      audio.loop("hurry", live && late ? 0.3 : 0);
      audio.loop("night", Math.min(0.4, g.time / 400));
      audio.loop("mower", live && g.phase === "play" && g.task?.id === "mow" ? (g.player.walking ? 0.3 : 0.16) : 0);
      audio.loop("vacuum", live && g.phase === "play" && g.task?.id === "vacuum" ? 0.22 : 0);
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
    const typing = (e: Event) => e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement;
    const down = (e: KeyboardEvent) => {
      const g = game.current;
      if (!g || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.code === "Escape" || e.code === "KeyP") && g.phase === "play" && !e.repeat) return setPaused(!pausedRef.current);
      if (g.phase === "ask" && !e.repeat) {
        if (e.code === "Digit1") change((s) => answerAsk(s, true));
        if (e.code === "Digit2" || e.code === "Escape") change((s) => answerAsk(s, false));
        return;
      }
      if (g.phase !== "play" || pausedRef.current) return;
      if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
      if (e.target instanceof HTMLButtonElement) e.target.blur();
      keys.current.add(e.code);
      if (e.repeat) return;
      if (e.code === "KeyE" || e.code === "Enter") change(act);
      if (e.code === "KeyR") change(shake);
      if (e.code === "Space") change(g.grab ? shake : notNow);
      if (e.code === "Tab") setNoteOpen((v) => !v);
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
    const title = document.title;
    const see = () => {
      const g = game.current;
      if (document.hidden) {
        left = Date.now();
        audio.suspend(true);
        const calls = ["Where did you go?", "(1) The project misses you", "Was it a real message?", "I can see you"];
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

  const grabbed = hud?.grabbed ?? 0;
  useEffect(() => {
    if (grabbed && touchRef.current) navigator.vibrate?.(60);
  }, [grabbed]);

  const confess = async (said: string) => {
    const g = game.current;
    if (!g || busy) return;
    setBusy(true);
    const facts: Facts = {
      project: plan.project, done: g.done, steps: g.steps, larps: g.larps, hits: g.stats.hits, finished: finished(g), nextStep: stepName(g),
      chores: g.needs.filter((id) => g.choresDone.includes(id)).map((id) => chore(id).name), away: g.stats.away,
    };
    const v = await askTomorrow(said, facts, storage.load().excuses);
    storage.rememberExcuse(said);
    setBusy(false);
    if (game.current !== g) return;
    void audio.play("stamp");
    const line = v.legit ? "legit" : /already/i.test(v.reply) ? "repeat" : "larp";
    setTimeout(() => void audio.play(`${line}-${voice}`), 350);
    if (g.phase === "call") return setVerdict(v);
    const points = score(g, v.legit), total = run.total + points, all = finished(g) && !needsLeft(g).length;
    const key = run.mode === "daily" ? `daily:${run.seed}` : run.mode;
    const step = finished(g) ? plan.steps[plan.steps.length - 1] : g.done === 0 ? plan.steps[0] : stepName(g);
    storage.update({
      badges: [...new Set([...storage.load().badges, ...g.won])],
      promise: { task: plan.project, step: plan.steps[0], day: storage.today() },
    });
    setResult({
      verdict: v, score: points, best: storage.recordScore(key, total), finished: all, left: leftover(g), step,
      art: `/art/${all && v.legit ? "proud" : !v.legit ? "guru" : "tom"}-${run.hero}.webp`,
    });
  };

  const share = async () => {
    if (!result) return;
    const name = run.mode === "daily" ? `Daily ${run.seed}` : run.mode === "endless" ? `Night ${run.night}` : "No clock";
    const text = `LARPing Productive, ${name}\n${result.verdict.legit ? "LEGIT" : "LARP"}: ${run.total + result.score} points\nTomorrow Me said: "${result.verdict.reply}"`;
    try {
      if (touch && navigator.share) await navigator.share({ text, url: location.origin });
      else await navigator.clipboard.writeText(`${text}\n${location.origin}`);
      setCopied(true);
    } catch {}
  };

  const spotAsk = hud?.ask?.kind === "spot" ? SPOTS.find((s) => s.id === hud.ask!.id) : null;
  const choreAsk = hud?.ask?.kind === "chore" ? chore(hud.ask.id as ChoreId) : null;
  const asking = spotAsk ?? choreAsk;
  const doneAlready = !!choreAsk && hud?.needs.length !== undefined && !!game && hud.ask?.id === "mirror";
  const portrait = `/art/${hud?.reflection ?? "tom"}-${run.hero}.webp`;
  const burnedOut = run.mode === "endless" && !!result && result.left > MAX_DEBT;

  return (
    <main className="fixed inset-0 overflow-hidden bg-night select-none">
      <canvas
        ref={canvas} className="absolute inset-0 h-full w-full touch-none" aria-label="A house seen from above, with a garden, a garage and a monster at the desk"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          const mouse = e.pointerType === "mouse";
          if (!mouse && !touchRef.current) {
            touchRef.current = true;
            setTouch(true);
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          stick.current = { x: mouse ? innerWidth / 2 : e.clientX, y: mouse ? innerHeight / 2 : e.clientY, dx: 0, dy: 0, mouse };
        }}
        onPointerMove={(e) => {
          const s = stick.current;
          if (!s) return;
          const dx = e.clientX - s.x, dy = e.clientY - s.y, len = Math.hypot(dx, dy), dead = s.mouse ? 34 : 10;
          s.dx = len > dead ? dx / Math.max(len, 1) : 0;
          s.dy = len > dead ? dy / Math.max(len, 1) : 0;
        }}
        onPointerUp={() => (stick.current = null)} onPointerCancel={() => (stick.current = null)}
      />

      {hud && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start gap-2 p-2 sm:gap-4 sm:p-4">
            <div className="hud flex items-center gap-3 sm:gap-5">
              <div className="leading-none">
                <div className={`font-display text-2xl font-bold tabular-nums sm:text-4xl ${hud.time > 255 && run.mode !== "chill" ? "text-alarm" : ""}`}>{run.mode === "chill" ? "∞" : hud.clock}</div>
                <div className="mt-1 text-[11px] sm:text-xs">{run.mode === "daily" ? "Tonight" : run.mode === "chill" ? "No clock" : `Night ${run.night}`}</div>
              </div>
              <div className="w-[34vw] max-w-72 space-y-1.5">
                <Bar name="Feels productive" value={hud.feels} text={`${hud.feels}%`} color={hud.feels > 70 ? "bg-alarm" : "bg-larp-bright"} />
                <Bar name="Actually done" value={(hud.done / hud.steps) * 100} text={`${hud.done}/${hud.steps}`} color="bg-legit-bright" />
              </div>
            </div>
            <div className="ml-auto flex gap-2">
              <button className="hud pointer-events-auto text-sm font-semibold" aria-expanded={noteOpen} onClick={() => setNoteOpen(!noteOpen)}>
                <span className="flex items-center gap-2"><Sprite name="note" size={22} /><span className="tabular-nums">{hud.needs.filter((n) => n.state === "done").length}/3</span></span>
              </button>
              <button className="hud pointer-events-auto text-sm font-semibold" onClick={() => storage.update({ muted: !save.muted })}>{save.muted ? "Sound off" : "Sound"}</button>
              <button className="hud pointer-events-auto text-sm font-semibold" onClick={() => setPaused(true)}>Pause</button>
            </div>
          </div>
          {(noteOpen || (hud.time < 14 && run.night === 1)) && (
            <aside className="paper pointer-events-none absolute top-20 right-2 w-64 !p-3 text-sm sm:top-24 sm:right-4 sm:w-72">
              <ul className="space-y-1.5">
                {hud.needs.map((n) => (
                  <li key={n.id} className={n.state ? "line-through opacity-60" : ""}>{plan.clues[n.id] ?? chore(n.id).clue}{n.state === "missed" ? " (missed)" : ""}</li>
                ))}
              </ul>
              <ul className="mt-2 space-y-1 border-t-2 border-leather/40 pt-2">
                {tonight(hash(`${run.seed}:${run.night}`)).challenges.map((id) => (
                  <li key={id} className={`flex items-center gap-2 ${hud.won.includes(id) ? "font-semibold text-legit" : ""}`}><Sprite name={CHALLENGES[id].icon} size={18} />{CHALLENGES[id].text}</li>
                ))}
              </ul>
            </aside>
          )}
          {hud.room && hud.phase === "play" && <p key={hud.room} className="room-name">{hud.room}</p>}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5">
            <p aria-live="polite" className={`hud max-w-xl text-sm leading-snug transition-opacity sm:text-base ${hud.message || hud.task || hud.step ? "" : "opacity-0"}`}>
              {hud.task ? <strong>{hud.task}</strong> : hud.message || (hud.step ? `Next small step: ${hud.step}` : "The project is done. Finish tonight's note.")}
            </p>
            <div className="pointer-events-auto flex shrink-0 items-end gap-2 sm:gap-3">
              <button className="round-btn bg-cream text-ink" disabled={hud.pulse > 0} onClick={() => change(notNow)} style={{ "--p": `${(hud.pulse / PULSE_COOLDOWN) * 360}deg` } as React.CSSProperties}>Not now</button>
              <button
                className={`round-btn big ${hud.label.startsWith("Hold: one") ? "bg-legit-bright" : "bg-gold"} text-ink`}
                onPointerDown={() => { holding.current = true; change(act); }}
                onPointerUp={() => (holding.current = false)} onPointerLeave={() => (holding.current = false)} onPointerCancel={() => (holding.current = false)}
                onContextMenu={(e) => e.preventDefault()}
              >
                {hud.label.startsWith("Hold") ? "Hold" : "Do it"}
              </button>
            </div>
          </div>
          {grabbed > 0 && (
            <button className="reset-btn" onPointerDown={(e) => { e.preventDefault(); change(shake); }}>
              Reset the larp
              <span className="block text-sm font-semibold">{touch ? "Tap" : "Mash R"} {PINGS[grabbed - 1].mash - hud.presses}×</span>
            </button>
          )}
        </>
      )}

      {hud?.phase === "ask" && asking && (
        <Dialog label={asking.name}>
          <div className="flex items-start gap-4">
            <Sprite name={asking.icon} size={74} className="mt-1" />
            <div>
              <h2 className="font-display text-2xl font-bold">{asking.name}</h2>
              <p className="mt-1 text-lg leading-snug"><Typed text={asking.pitch} high={false} /></p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-larp" onClick={() => change((g) => answerAsk(g, true))}>1. Do it</button>
            <button className="btn btn-paper" onClick={() => change((g) => answerAsk(g, false))}>2. Walk away</button>
            {doneAlready && <button className="btn btn-paper" onClick={() => change(lookInMirror)}>Just look</button>}
          </div>
        </Dialog>
      )}
      {hud?.phase === "mini" && hud.mini && (
        <MiniGame
          key={hud.mini} id={hud.mini} portrait={portrait}
          onDone={(q) => change((g) => { if (g.mini) finishChore(g, g.mini, q); })}
          onQuit={() => change((g) => { g.mini = null; g.phase = "play"; })}
        />
      )}
      {hud?.phase === "mirror" && (
        <Dialog label="The mirror">
          <div className="mirror">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portrait} alt="Your reflection" className="h-full -scale-x-100" />
          </div>
          <p className="mt-4 text-lg leading-snug"><Typed text={MIRROR[hud.reflection]} high={voice === "f"} /></p>
          <p className="mt-2 text-sm">You feel {hud.feels}% productive. You are {Math.round((hud.done / hud.steps) * 100)}% done.</p>
          <button className="btn btn-ink mt-4" autoFocus onClick={() => change(leaveMirror)}>Look away</button>
        </Dialog>
      )}
      {hud?.phase === "mom" && (
        <Dialog label="Mom is calling">
          <h2 className="font-display text-2xl font-bold">Mom is calling</h2>
          <p className="mt-2 text-lg"><Typed text="Hi, honey! I'm not bothering you, am I? Did you eat?" /></p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ink" onClick={() => change((g) => answerMom(g, true))}>Talk for twenty minutes</button>
            <button className="btn btn-paper" onClick={() => change((g) => answerMom(g, false))}>&quot;Call you tomorrow, love you&quot;</button>
          </div>
        </Dialog>
      )}
      {hud?.phase === "call" && (
        <Dialog label="Tomorrow You is calling">
          <Portrait src={`/art/tom-${run.hero}.webp`}>
            <h2 className="font-display text-2xl font-bold">Tomorrow You is calling</h2>
            <div className="mt-2">
              {verdict ? (
                <>
                  <Reply verdict={verdict} high={voice === "f"} />
                  <button className="btn btn-ink mt-3" autoFocus onClick={() => { change((g) => resolveCall(g, verdict.legit)); setVerdict(null); }}>Hang up</button>
                </>
              ) : (
                <Confess busy={busy} onSay={(t) => void confess(t)} question={`You feel amazing. I can tell. So what did we actually do for ${plan.project}?`} />
              )}
            </div>
          </Portrait>
        </Dialog>
      )}
      {hud?.phase === "over" && (
        <Dialog label="The morning after" wide={!!result}>
          {!result ? (
            <Portrait src={`/art/tom-${run.hero}.webp`}>
              <h2 className="font-display text-2xl font-bold">{hud.done >= hud.steps ? "It is done." : "Midnight."}</h2>
              <div className="mt-2">
                <Confess busy={busy} onSay={(t) => void confess(t)} question={hud.done >= hud.steps ? "Wait. The desk is empty. What did you do last night?" : "I'm standing in front of the desk. Be honest with me. What did you do last night?"} />
              </div>
            </Portrait>
          ) : (
            <Portrait src={result.art}>
              <Reply verdict={result.verdict} high={voice === "f"} />
              <p className="mt-2 font-display text-5xl font-bold tabular-nums">{run.total + result.score}<span className="ml-3 font-sans text-base font-semibold">{result.best ? "points, a new best" : "points"}</span></p>
              <p className="mt-1 text-sm">{hud.done}/{hud.steps} real steps, {hud.needs.filter((n) => n.state === "done").length}/3 chores that mattered{hud.won.length ? `, stickers: ${hud.won.map((id) => CHALLENGES[id].name).join(", ")}` : ""}.</p>
              {burnedOut && <p className="mt-2 font-semibold text-larp">Too much left over. The run ends here.</p>}
              <div className="sticky-note mt-4">
                <p className="font-semibold">Now the real one. First step for {plan.project}:</p>
                <p className="font-display text-xl font-bold">{plan.steps[0]}</p>
                <button className="btn btn-larp mt-2" onClick={() => onTimer(plan.steps[0])}>Do it for two minutes, now</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {run.mode === "endless" && !burnedOut ? (
                  <button className="btn btn-ink" onClick={() => onNext({ ...run, night: run.night + 1, debt: result.left, total: run.total + result.score })}>{result.left ? `Next night, ${result.left} left over` : "Next night"}</button>
                ) : (
                  <button className="btn btn-ink" onClick={() => onNext({ ...run, night: 1, debt: 0, total: 0, seed: run.mode === "daily" ? run.seed : freshSeed() })}>One more try</button>
                )}
                <button className="btn btn-paper" onClick={() => void share()}>{copied ? "Copied" : "Share"}</button>
                <button className="btn btn-paper" onClick={onMenu}>Menu</button>
              </div>
            </Portrait>
          )}
        </Dialog>
      )}
      {paused && (
        <Dialog label="Paused">
          <h2 className="font-display text-3xl font-bold">Paused</h2>
          <ul className="mt-3 space-y-1.5">
            <li>Work at the desk: hold {touch ? "the big button" : <kbd>E</kbd>} near the monster. Flow makes you faster.</li>
            <li>Do only the three chores on the note. The rest is larp.</li>
            <li>Messages: bigger means faster. {touch ? "\"Not now\"" : <kbd>Space</kbd>} pushes them away.</li>
            <li>Caught by one? Reset the larp by {touch ? "tapping" : <>mashing <kbd>R</kbd></>} before the ring runs out.</li>
            <li>Feeling too productive? Stand on the lawn and hold to touch grass.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-larp" autoFocus onClick={() => setPaused(false)}>Keep going</button>
            <button className="btn btn-paper" onClick={onMenu}>Give up tonight</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

const MIRROR = {
  guru: "Look at that smile. Six colours of sticky notes and not one of them is about the project. You are dressed as someone who works.",
  tom: "Hm. Tired eyes, honest face. You have not done much yet, and you know it. That is a better start than it feels.",
  proud: "Oh. There you are. No costume tonight. You look like someone who is going to sleep well.",
};

function Bar({ name, value, text, color }: { name: string; value: number; text: string; color: string }) {
  return (
    <div>
      <div className="flex justify-between gap-2 text-[11px] leading-tight font-semibold sm:text-sm"><span className="truncate">{name}</span><span className="tabular-nums">{text}</span></div>
      <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-cream/20 sm:h-3">
        <div className={`h-full rounded-full transition-[width] duration-200 ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
