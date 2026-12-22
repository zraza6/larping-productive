"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { askPlan } from "@/game/ai";
import * as audio from "@/game/audio";
import { task, type Plan } from "@/game/content";
import type { Mode } from "@/game/engine";
import { loadArt, type Art } from "@/game/render";
import * as storage from "@/game/storage";
import Evening from "./Evening";
import Menu from "./Menu";
import { freshSeed, voiceOf, type Run } from "./types";
import { Dialog, Film, RealTimer, Typed } from "./ui";
import Versus from "./Versus";

type Screen = { at: "menu" } | { at: "talk"; run: Run; plays: number } | { at: "versus"; run: Run; plan?: Plan; art?: Art } | { at: "play"; run: Run; plan: Plan; art: Art };

export default function Game() {
  const save = useSyncExternalStore(storage.subscribe, storage.load, storage.serverSave);
  const day = useSyncExternalStore(storage.subscribe, storage.today, () => "");
  const [screen, setScreen] = useState<Screen>({ at: "menu" });
  const [timer, setTimer] = useState<string | null>(null);

  useEffect(() => audio.setMuted(save.muted), [save.muted]);

  const fight = useCallback(async (run: Run) => {
    setScreen({ at: "versus", run });
    if (run.night === 1) void audio.play("intro");
    try {
      const [plan, art] = await Promise.all([askPlan(run.task), loadArt(run.hero)]);
      setScreen((s) => (s.at === "versus" && s.run === run ? { at: "versus", run, plan, art } : s));
    } catch {
      setScreen({ at: "menu" });
    }
  }, []);

  /** The third evening in a day, somebody has to say something. */
  const begin = useCallback((run: Run) => {
    audio.unlock();
    const plays = run.night === 1 ? storage.countPlay() : 1;
    if (plays >= 3 && plays % 3 === 0) return setScreen({ at: "talk", run, plays });
    void fight(run);
  }, [fight]);

  const menu = () => {
    audio.silence();
    setScreen({ at: "menu" });
  };
  const start = (mode: Mode) => begin({ mode, night: 1, left: 0, total: 0, seed: mode === "daily" ? storage.today() : freshSeed(), task: save.task, hero: save.hero });

  return (
    <>
      {screen.at === "menu" && <Menu save={save} day={day} onStart={start} onTimer={setTimer} />}
      {screen.at === "talk" && (
        <main className="menu relative min-h-dvh">
          <Film name="title" loop />
          <Dialog label="A word from Tomorrow You">
            <div className="talk">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/tom-${screen.run.hero}.webp`} alt="" />
              <div>
                <p className="text-xl leading-snug"><Typed high={voiceOf(screen.run.hero) === "f"} text={`Evening number ${screen.plays} today. You're playing a game about avoiding ${task(screen.run.task).name} instead of doing it. You see it too, right?`} /></p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn btn-legit" onClick={() => { setTimer(task(screen.run.task).steps[0]); menu(); }}>Fine. 2 real minutes.</button>
                  <button className="btn btn-larp" onClick={() => void fight(screen.run)}>One more try</button>
                </div>
              </div>
            </div>
          </Dialog>
        </main>
      )}
      {screen.at === "versus" && (
        <Versus
          run={screen.run} ready={!!screen.plan && !!screen.art}
          onGo={() => screen.plan && screen.art && setScreen({ at: "play", run: screen.run, plan: screen.plan, art: screen.art })}
        />
      )}
      {screen.at === "play" && (
        <Evening key={`${screen.run.seed}:${screen.run.night}`} run={screen.run} plan={screen.plan} art={screen.art} save={save} onNext={begin} onMenu={menu} onTimer={setTimer} />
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
