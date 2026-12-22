"use client";

import { useEffect, useState } from "react";
import { PINGS, type Plan } from "@/game/content";
import {
  BOSS_HP, PULSE_COOLDOWN, act, answerMom, arrive, beaten, finishChore, leaveMirror, leftover, notNow, pressDuel, resolveCall, score, shake, stopDuel, toggleTorch, type Dir,
} from "@/game/engine";
import type { Art } from "@/game/render";
import * as storage from "@/game/storage";
import Call from "./Call";
import HouseMap from "./HouseMap";
import { Ending, Send, type Outcome } from "./Ending";
import { factsOf, type Hud } from "./hud";
import MiniGame from "./minigames/MiniGame";
import type { Run } from "./types";
import { Dialog, Sprite, Typed } from "./ui";
import { useEvening } from "./useEvening";

const MIRROR = {
  guru: "Nice costume. Who are you supposed to be?",
  tom: "Tired eyes. Honest face. Good start.",
  proud: "Oh. There you are.",
};

export default function Evening({ run, plan, art, save, onNext, onMenu, onTimer }: {
  run: Run; plan: Plan; art: Art; save: storage.Save; onNext: (run: Run) => void; onMenu: () => void; onTimer: (step: string) => void;
}) {
  const { canvas, deep, view, cycle, game, hud, touch, paused, setPaused, map, openMap, change, pointer, hold, voice } = useEvening(run, plan, art);
  const [facts, setFacts] = useState<Outcome["facts"] | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const phase = hud?.phase, grabbed = hud?.grabbed ?? 0;

  const finish = () => change((g) => {
    g.phase = "over";
    setOutcome({ won: beaten(g), score: score(g), vibes: g.vibes, left: leftover(g), stickers: [...g.won], facts: factsOf(g) });
  });
  // Midnight: the engine ends the evening by itself, so collect the result once.
  if (phase === "over" && !outcome && hud) queueOutcome(setOutcome, game);
  if (phase === "call" && !facts) queueFacts(setFacts, game);
  if (phase === "play" && facts) setFacts(null);
  useEffect(() => {
    if (grabbed && touch) navigator.vibrate?.(60);
  }, [grabbed, touch]);

  const portrait = `/art/${hud?.face ?? "tom"}-${run.hero}.webp`;
  return (
    <main className="fixed inset-0 overflow-hidden bg-night select-none">
      <canvas ref={deep} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none" aria-label="A house at night, a boss at your desk" onContextMenu={(e) => e.preventDefault()} {...pointer} />
      {hud && phase !== "over" && phase !== "send" && <TopBar hud={hud} plan={plan} run={run} view={view} touch={touch} onView={() => cycle()} onMap={() => openMap(true)} onPause={() => setPaused(true)} />}
      {hud?.room && phase === "play" && !hud.dueling && <p key={hud.room} className="room-name">{hud.room}</p>}
      {hud && (phase === "play" || phase === "drive") && !hud.dueling && <Steps hud={hud} />}
      {hud && phase === "drive" && (
        <>
          <p className="shout-line is-low"><span className="flex items-center gap-3"><kbd className="key">{touch ? "Drag" : "WASD"}</kbd>Follow the green arrows home</span></p>
          <div className="actions"><button className="round-btn bg-cream text-ink" onClick={() => change(arrive)}>Skip{!touch && <kbd>E</kbd>}</button></div>
        </>
      )}
      {hud && phase === "play" && (
        <>
          {hud.hint && !hud.dueling ? (
            <p className="shout-line"><span className="flex items-center gap-3"><kbd className="key">{hud.hint.key === "Space" ? (touch ? "Not now" : "Space") : touch ? "Drag" : "WASD"}</kbd>{hud.hint.text}</span></p>
          ) : (hud.message || hud.task) && <p aria-live="polite" className="shout-line"><span>{hud.task ? hud.task : hud.message}</span></p>}
          {hud.dueling ? <Pad onPress={(d) => change((g) => pressDuel(g, d))} onStop={() => change(stopDuel)} onNotNow={() => change(notNow)} pulse={hud.pulse} touch={touch} /> : (
            <div className="actions">
              <button className="round-btn bg-cream text-ink" disabled={hud.pulse > 0} onClick={() => change(notNow)} style={{ "--p": `${(hud.pulse / PULSE_COOLDOWN) * 360}deg` } as React.CSSProperties}>
                Not now{!touch && <kbd>Space</kbd>}
              </button>
              {hud.torch && <button className={`round-btn text-ink ${hud.torch === "on" ? "bg-gold" : "bg-cream"}`} onClick={() => change(toggleTorch)}>Light{!touch && <kbd>F</kbd>}</button>}
              <button
                className={`round-btn big text-ink ${hud.label ? "bg-legit-bright is-ready" : "bg-gold"}`}
                onPointerDown={() => { hold(true); change(act); }} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} onPointerCancel={() => hold(false)}
                onContextMenu={(e) => e.preventDefault()}
              >
                {hud.label === "WORK!" ? "WORK!" : "DO IT"}{!touch && <kbd>E</kbd>}
              </button>
            </div>
          )}
          {grabbed > 0 && (
            <button className="reset-btn" onPointerDown={(e) => { e.preventDefault(); change(shake); }}>
              {touch ? "Tap here" : <>Press <kbd className="key">R</kbd></>} {PINGS[grabbed - 1].mash - hud.presses > 1 ? `${PINGS[grabbed - 1].mash - hud.presses} times` : "once"}
              <span className="block text-base font-bold">to shake the message off</span>
              <span className="grab-time"><i style={{ width: `${hud.holdLeft * 100}%` }} /></span>
            </button>
          )}
        </>
      )}
      {phase === "mini" && hud?.mini && (
        <MiniGame
          key={hud.mini} id={hud.mini} portrait={portrait}
          onDone={(q) => change((g) => { if (g.mini) finishChore(g, g.mini, q); })} onQuit={() => change((g) => { g.mini = null; g.phase = "play"; })}
        />
      )}
      {phase === "mirror" && hud && (
        <Dialog label="The mirror">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="mirror"><img src={portrait} alt="Your reflection" className="h-full -scale-x-100" /></div>
          <p className="mt-3 text-center text-2xl font-semibold"><Typed text={MIRROR[hud.face]} high={voice === "f"} /></p>
          <button className="btn btn-legit mt-3 w-full text-lg" autoFocus onClick={() => change(leaveMirror)}>{hud.feels > 0 ? "Take the costume off" : "Back to it"}</button>
        </Dialog>
      )}
      {phase === "mom" && (
        <Dialog label="Mom is calling">
          <h2 className="font-display text-3xl font-black">Mom is calling</h2>
          <p className="mt-2 text-xl"><Typed text="Hi, honey! Did you eat?" /></p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button className="answer" onClick={() => change((g) => answerMom(g, true))}><Sprite name="heart" size={26} /> Talk to her. 18 min</button>
            <button className="answer" onClick={() => change((g) => answerMom(g, false))}><Sprite name="fx-clock" size={26} /> &quot;Tomorrow, love you&quot;</button>
          </div>
        </Dialog>
      )}
      {phase === "call" && facts && <Call hero={run.hero} facts={facts} onDone={(legit) => change((g) => resolveCall(g, legit))} />}
      {phase === "send" && <Send onSent={finish} />}
      {phase === "over" && outcome && <Ending run={run} plan={plan} outcome={outcome} touch={touch} onNext={onNext} onMenu={onMenu} onTimer={onTimer} />}
      {map && <HouseMap g={map} hero={run.hero} touch={touch} onClose={() => openMap(false)} />}
      {paused && (
        <Dialog label="Paused">
          <div className="grid gap-2 text-lg font-semibold">
            <p className="flex items-center gap-3"><Sprite name="fx-yes" size={40} />Your desk and your list make him smaller.</p>
            <p className="flex items-center gap-3"><Sprite name="fx-star" size={40} />Everything else feels great.</p>
            <p className="flex items-center gap-3"><Sprite name="ping0a" size={40} />{touch ? "Not now" : "Space"} sends messages and furniture away.</p>
            <p className="flex items-center gap-3"><Sprite name="clover" size={40} />Stand on grass, hold {touch ? "the button" : "E"}: a clear head.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-legit" autoFocus onClick={() => setPaused(false)}>Keep going</button>
            <button className="btn btn-paper" onClick={() => storage.update({ muted: !save.muted })}>{save.muted ? "Sound on" : "Sound off"}</button>
            <button className="btn btn-paper" onClick={onMenu}>Give up</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

type GameRef = ReturnType<typeof useEvening>["game"];
function queueOutcome(set: (o: Outcome) => void, game: GameRef) {
  queueMicrotask(() => {
    const g = game.current;
    if (g) set({ won: beaten(g), score: score(g), vibes: g.vibes, left: leftover(g), stickers: [...g.won], facts: factsOf(g) });
  });
}
function queueFacts(set: (f: Outcome["facts"]) => void, game: GameRef) {
  queueMicrotask(() => {
    if (game.current) set(factsOf(game.current));
  });
}

/** The day as a list. One line is next, and it says where. */
function Steps({ hud }: { hud: Hud }) {
  return (
    <section className="steps" aria-label="What to do">
      <p className="steps-now" aria-live="polite">{hud.now}</p>
      <ol>
        {hud.steps.map((s) => <li key={s.text} className={s.state ? `is-${s.state}` : ""}><i aria-hidden />{s.text}</li>)}
      </ol>
    </section>
  );
}

const VIEWS = { top: "Above", behind: "Behind", eyes: "Eyes" };
function TopBar({ hud, plan, run, view, touch, onView, onMap, onPause }: {
  hud: Hud; plan: Plan; run: Run; view: keyof typeof VIEWS; touch: boolean; onView: () => void; onMap: () => void; onPause: () => void;
}) {
  const max = Math.max(BOSS_HP, hud.hp);
  return (
    <div className="topbar">
      <div className="hud flex items-center gap-2 sm:gap-3">
        <span className={`font-display text-xl font-black tabular-nums sm:text-4xl ${hud.time > 510 && run.mode !== "chill" ? "text-alarm" : ""}`}>{run.mode === "chill" ? "∞" : hud.clock}</span>
        {run.mode === "endless" && <span className="text-xs font-bold">Night {run.night}</span>}
      </div>
      <div data-task={plan.task} className={`bossbar ${hud.bossHurt ? "is-hurt" : ""} ${hud.bossFed ? "is-fed" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/art/him-${hud.bossFed ? "laugh" : hud.bossHurt ? "worry" : hud.bossPhase === 3 ? "cry" : hud.bossPhase === 2 ? "angry" : "smug"}.webp`} alt="" className="bossface" />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between text-xs font-black tracking-wide uppercase sm:text-base"><span className="truncate">{plan.name}</span><span>{hud.bossPhase === 3 ? "CATCH HIM!" : ""}</span></p>
          <div className="hearts" role="img" aria-label={`Boss health ${hud.hp} of ${max}`}>
            {Array.from({ length: max }, (_, i) => <span key={i} className={i < hud.hp ? (i >= BOSS_HP ? "extra" : "full") : ""} />)}
          </div>
        </div>
      </div>
      <div className="flex items-start gap-1.5 sm:gap-2">
        <ul className="hud flex items-center gap-1 !p-1.5" aria-label="Your list tonight">
          {hud.legit.map((c) => (
            <li key={c.id} title={c.id} className={`legit-chip ${c.state}`}><Sprite name={c.icon} size={30} />{c.state && <Sprite name={c.state === "done" ? "fx-yes" : "fx-no"} size={22} className="chip-mark" />}</li>
          ))}
        </ul>
        <button className="hud view-btn" onClick={onMap} aria-label="Open the map">
          <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden><path d="M2 3 8 1 16 4 22 2V13L16 15 8 12 2 14ZM8 1V12M16 4V15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
          <span>Map{!touch && " (M)"}</span>
        </button>
        <button className="hud view-btn" onClick={onView} aria-label={`Change the view. Now: ${VIEWS[view]}`}>
          <svg viewBox="0 0 24 16" width="24" height="16" aria-hidden><path d="M1 8C5 2 19 2 23 8 19 14 5 14 1 8Z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="8" r="3.4" fill="currentColor" /></svg>
          <span>{VIEWS[view]}{!touch && " (V)"}</span>
        </button>
        <button className="hud text-sm font-bold" onClick={onPause} aria-label="Pause">II</button>
      </div>
      {hud.feels > 0 && (
        <div className="feel-meter">
          <span>Feeling productive</span>
          <div><i style={{ width: `${hud.feels}%` }} /></div>
          <strong>{hud.feels}%</strong>
        </div>
      )}
    </div>
  );
}

const PAD: [Dir, string, string][] = [["up", "↑", "col-start-2"], ["left", "←", "col-start-1 row-start-2"], ["down", "↓", "col-start-2 row-start-2"], ["right", "→", "col-start-3 row-start-2"]];
function Pad({ onPress, onStop, onNotNow, pulse, touch }: { onPress: (d: Dir) => void; onStop: () => void; onNotNow: () => void; pulse: number; touch: boolean }) {
  return (
    <div className="pad">
      <div className={`pad-keys grid grid-cols-3 gap-2 ${touch ? "is-touch" : ""}`}>
        {PAD.map(([d, label, at]) => <button key={d} className={at} aria-label={d} onPointerDown={(e) => { e.preventDefault(); onPress(d); }}>{label}</button>)}
      </div>
      <div className="mt-2 flex gap-2">
        <button className="hud text-sm font-bold" disabled={pulse > 0} style={{ opacity: pulse > 0 ? 0.5 : 1 }} onClick={onNotNow}>Not now{touch ? "" : " (Space)"}</button>
        <button className="hud text-sm font-bold" onClick={onStop}>Stop{touch ? "" : " (Esc)"}</button>
      </div>
    </div>
  );
}
