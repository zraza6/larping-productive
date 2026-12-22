"use client";

import { useState } from "react";
import { CHALLENGES, chore, type Plan } from "@/game/content";
import { hash, tonight } from "@/game/engine";
import { Portrait } from "./Portrait";
import { voiceOf, type Run } from "./types";
import { Dialog, Sprite, Typed } from "./ui";

/** The note on the fridge: the only place that says what matters tonight. */
export function Note({ run, plan, plays, onGo, onTimer }: { run: Run; plan: Plan; plays: number; onGo: () => void; onTimer: () => void }) {
  const night = tonight(hash(`${run.seed}:${run.night}`));
  const [warned, setWarned] = useState(plays < 3 || run.night > 1);
  const high = voiceOf(run.hero) === "f";
  if (!warned) {
    return (
      <main className="menu relative min-h-dvh">
      <div className="menu-art" aria-hidden />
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
    <main className="menu relative min-h-dvh">
      <div className="menu-art" aria-hidden />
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
