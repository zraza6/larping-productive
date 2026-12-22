"use client";

import { CHALLENGES, HEROES, TASKS, task, type ChallengeId } from "@/game/content";
import type { Mode } from "@/game/engine";
import { update, type Save } from "@/game/storage";
import { Film, Sprite, Walker } from "./ui";

const VIEWS: [Save["view"], string][] = [["top", "Above"], ["behind", "Behind"], ["front", "Front"], ["eyes", "Eyes"]];

export default function Menu({ save, day, onStart, onTimer }: { save: Save; day: string; onStart: (mode: Mode) => void; onTimer: (step: string) => void }) {
  const promise = save.promise && day && save.promise.day !== day && save.promise.kept === undefined ? save.promise : null;
  const stickers = Object.keys(CHALLENGES) as ChallengeId[];
  return (
    <main className="menu relative min-h-dvh overflow-x-hidden text-cream">
      <Film name="title" loop />
      <div className="menu-shade" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-7xl flex-col justify-between gap-3 px-3 py-4 sm:px-8 sm:py-5">
        <header className="flex items-start justify-between gap-4 max-sm:min-h-[21dvh]">
          <h1 className="title font-display text-[clamp(2.1rem,min(8vw,13vh),6.2rem)] leading-[0.92] font-black">LARPing<br />Productive</h1>
          <ul className="mt-2 hidden max-w-64 flex-wrap justify-end gap-1.5 md:flex [@media(max-height:520px)]:!hidden" aria-label="Stickers">
            {stickers.map((id) => (
              <li key={id} title={`${CHALLENGES[id].name}: ${CHALLENGES[id].text}`} className={`grid size-10 place-items-center rounded-full border-2 border-ink bg-cream ${save.badges.includes(id) ? "" : "opacity-35 grayscale"}`}>
                <Sprite name={CHALLENGES[id].icon} size={24} />
                <span className="sr-only">{CHALLENGES[id].name}{save.badges.includes(id) ? ", earned" : ", not yet"}</span>
              </li>
            ))}
          </ul>
        </header>

        {promise && (
          <section className="paper mx-auto flex w-full max-w-2xl flex-wrap items-center gap-3 !py-3">
            <Sprite name={`task-${promise.task}`} size={64} />
            <p className="min-w-48 flex-1"><strong>Yesterday you promised:</strong> &quot;{promise.step}&quot;</p>
            <button className="btn btn-legit" onClick={() => update({ promise: { ...promise, kept: true }, kept: save.kept + 1 })}>I did it</button>
            <button className="btn btn-paper" onClick={() => onTimer(promise.step)}>2 minutes, now</button>
          </section>
        )}

        <section className="mt-auto rounded-2xl bg-night/80 p-3 sm:px-5 sm:py-4 [@media(max-height:520px)]:!p-2">
          <h2 className="short-hide text-center font-display text-xl font-black sm:text-3xl">What are you running from?</h2>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:mt-3 sm:grid-cols-6 sm:gap-3">
            {TASKS.map((t) => (
              <button key={t.id} aria-pressed={save.task === t.id} onClick={() => update({ task: t.id })} className={`tile ${save.task === t.id ? "is-on" : ""}`}>
                <Sprite name={`task-${t.id}`} size={104} className="tile-art tile-size" />
                <span>{t.name.replace("The ", "")}</span>
              </button>
            ))}
          </div>
          <div className="menu-row mt-3 flex flex-wrap items-end justify-center gap-3 sm:mt-4 sm:gap-6">
            <div className="flex gap-1.5 sm:gap-2" role="group" aria-label="Your character">
              {HEROES.map((h) => (
                <button key={h.id} aria-pressed={save.hero === h.id} aria-label={h.name} onClick={() => update({ hero: h.id })} className={`hero-pick ${save.hero === h.id ? "is-on" : ""}`}>
                  <Walker hero={h.id} size={66} />
                </button>
              ))}
            </div>
            <button className="btn btn-larp play-btn" onClick={() => onStart("daily")}>FIGHT {task(save.task).name.replace("The ", "").toUpperCase()}</button>
            <div className="view-pick" role="group" aria-label="Where you watch from">
              {VIEWS.map(([id, name]) => <button key={id} aria-pressed={save.view === id} onClick={() => update({ view: id })}>{name}</button>)}
            </div>
            <div className="flex gap-2">
              <button className="btn btn-line" onClick={() => onStart("endless")}>Endless</button>
              <button className="btn btn-line" onClick={() => onStart("chill")}>No clock</button>
            </div>
          </div>
        </section>
        <p className="short-hide text-center text-xs text-parchment/90">
          {save.best[`daily:${day}`] ? `Tonight's best ${save.best[`daily:${day}`]} · ` : ""}{save.kept ? `Real promises kept: ${save.kept} · ` : ""}
          Keyboard, touch, mouse, gamepad · 18+ · AI plans your evening
        </p>
      </div>
    </main>
  );
}
