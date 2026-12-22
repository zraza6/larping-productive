"use client";

import { useState } from "react";
import { CHALLENGES, HEROES, type ChallengeId, type HeroId } from "@/game/content";
import type { Mode } from "@/game/engine";
import { update, type Save } from "@/game/storage";
import { Sprite } from "./ui";

const IDEAS = ["my database project", "studying for the exam", "that job application", "the email I keep avoiding", "cleaning my room"];

export default function Menu({ save, day, onStart, onTimer }: {
  save: Save; day: string; onStart: (mode: Mode, task: string, hero: HeroId) => void; onTimer: (step: string) => void;
}) {
  const [task, setTask] = useState<string | null>(null);
  const value = task ?? save.task;
  const promise = save.promise && day && save.promise.day !== day && save.promise.kept === undefined ? save.promise : null;
  const start = (mode: Mode) => onStart(mode, value.trim(), save.hero);
  return (
    <main className="menu relative min-h-dvh overflow-x-hidden text-cream">
      <div className="menu-art" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col justify-between gap-6 px-4 py-6 sm:px-8 sm:py-8">
        <header className="max-sm:min-h-[44dvh]">
          <h1 className="title font-display text-[clamp(2.4rem,8.5vw,6rem)] leading-[0.95] font-black">LARPing<br />Productive</h1>
          <p className="mt-3 max-w-md text-base text-parchment sm:text-lg">
            One project. One night. A whole house full of things that feel like work.
          </p>
        </header>

        <div className="grid items-end gap-4 lg:grid-cols-[1.25fr_1fr]">
          <form
            className="paper"
            onSubmit={(e) => {
              e.preventDefault();
              start("daily");
            }}
          >
            <label htmlFor="task" className="font-display text-xl font-bold sm:text-2xl">What are you really avoiding?</label>
            <p className="mt-1 text-sm">It becomes the monster at your desk. You leave with a real first step.</p>
            <input
              id="task" className="field mt-3" maxLength={140} value={value} placeholder="my database project" autoComplete="off"
              onChange={(e) => setTask(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {IDEAS.map((i, n) => <button key={i} type="button" className={`chip ${n > 2 ? "max-sm:hidden" : ""}`} onClick={() => setTask(i)}>{i}</button>)}
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">Who is staying up tonight?</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {HEROES.map((h) => (
                  <button
                    key={h.id} type="button" aria-pressed={save.hero === h.id} onClick={() => update({ hero: h.id })}
                    className={`hero-card ${save.hero === h.id ? "is-on" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/art/proud-${h.id}.webp`} alt="" className="aspect-square w-full object-cover object-top" />
                    <span className="block py-1 text-sm font-semibold">{h.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-larp grow text-lg">Play tonight</button>
              <button type="button" className="btn btn-paper" onClick={() => start("endless")}>Endless nights</button>
              <button type="button" className="btn btn-paper" onClick={() => start("chill")}>No clock</button>
            </div>
            <p className="mt-3 text-xs">For players 18+. Don&apos;t type private information: your task is sent to an AI model to plan the evening.</p>
          </form>

          <div className="flex flex-col gap-3">
            {promise && (
              <section className="paper">
                <h2 className="font-display text-xl font-bold">Yesterday You left a promise</h2>
                <p className="mt-1">&quot;{promise.step}&quot;, for {promise.task}. Did it happen?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-ink" onClick={() => update({ promise: { ...promise, kept: true }, kept: save.kept + 1 })}>It did</button>
                  <button className="btn btn-paper" onClick={() => onTimer(promise.step)}>Not yet, two minutes now</button>
                </div>
              </section>
            )}
            <section className="glass">
              <h2 className="font-display text-lg font-bold">Sticker book</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(CHALLENGES) as ChallengeId[]).map((id) => (
                  <li key={id} title={`${CHALLENGES[id].name}: ${CHALLENGES[id].text}`} className={`grid size-11 place-items-center rounded-full bg-cream ${save.badges.includes(id) ? "" : "opacity-25 grayscale"}`}>
                    <Sprite name={CHALLENGES[id].icon} size={28} />
                    <span className="sr-only">{CHALLENGES[id].name}{save.badges.includes(id) ? ", earned" : ", not yet"}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-parchment">
                {save.best[`daily:${day}`] ? `Tonight's best: ${save.best[`daily:${day}`]}. ` : "Tonight is the same for everyone. "}
                {save.best.endless ? `Endless best: ${save.best.endless}. ` : ""}
                {save.kept ? `Real promises kept: ${save.kept}.` : ""}
              </p>
            </section>
            <section className="glass text-sm text-parchment">
              <p><kbd>WASD</kbd> walk, <kbd>E</kbd> act or hold to work, <kbd>Space</kbd> say &quot;Not now&quot;, <kbd>R</kbd> shake off a message.</p>
              <p className="mt-2">Touch, mouse and gamepads work too.</p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
