"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { askPlan } from "@/game/ai";
import * as audio from "@/game/audio";
import type { HeroId, Plan } from "@/game/content";
import { hash, tonight, type Mode } from "@/game/engine";
import { DEFAULT_TASK } from "@/game/plan";
import { loadArt, type Art } from "@/game/render";
import * as storage from "@/game/storage";
import { Evening } from "./Evening";
import Menu from "./Menu";
import { Note } from "./Note";
import { freshSeed, type Run } from "./types";
import { RealTimer, Sprite } from "./ui";

type Screen =
  | { at: "menu" } | { at: "loading"; run: Run } | { at: "note"; run: Run; plan: Plan; art: Art; plays: number } | { at: "play"; run: Run; plan: Plan; art: Art };

const dailySeed = () => storage.today();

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
