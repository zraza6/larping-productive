"use client";

import { CHALLENGES, HEROES, TASKS, task, type ChallengeId } from "@/game/content";
import type { Mode } from "@/game/engine";
import { play, unlock } from "@/game/audio";
import { update, type Save } from "@/game/storage";
import { Sprite, Title } from "./ui";

const VIEWS: [Save["view"], string][] = [["behind", "Behind"], ["eyes", "Eyes"], ["top", "Above"]];
const LINES: Record<Save["task"], string> = { project: "The project", exam: "The exam", job: "The job application", email: "That one email", room: "My room", gym: "The workout" };

/** Browsers only allow sound after the first click, so every click asks. */
function tap(name: string) {
  unlock();
  void play(name === "cloth" ? "map-open" : name);
}

/** The start screen is a to-do list on your wall, and the thing on it is sitting right there. */
export default function Menu({ save, day, onStart, onTimer }: { save: Save; day: string; onStart: (mode: Mode) => void; onTimer: (step: string) => void }) {
  const promise = save.promise && day && save.promise.day !== day && save.promise.kept === undefined ? save.promise : null;
  const earned = (Object.keys(CHALLENGES) as ChallengeId[]).filter((id) => save.badges.includes(id)), best = save.best[`daily:${day}`];
  return (
    <main className="menu">
      <Title hero={save.hero} task={save.task} />
      <div className="menu-shade" aria-hidden />
      <div className="menu-wall">
        <h1 className="menu-title">LARPing<br />Productive</h1>
        <section className="note">
          <h2>Tonight I am avoiding</h2>
          <div role="radiogroup" aria-label="What you are avoiding">
            {TASKS.map((t) => (
              <button key={t.id} role="radio" aria-checked={save.task === t.id} className="note-line" onClick={() => { tap("boss-laugh"); update({ task: t.id }); }}>
                <i aria-hidden />{LINES[t.id]}
              </button>
            ))}
          </div>
          <button className="fight" onClick={() => onStart("daily")}>Fight {task(save.task).name.toLowerCase()}</button>
        </section>
        <div className="menu-picks">
          <div className="picks" role="group" aria-label="Your character">
            {HEROES.map((h) => (
              <button key={h.id} aria-pressed={save.hero === h.id} aria-label={h.name} title={h.name} onClick={() => { tap("cloth"); update({ hero: h.id }); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/face-${h.id}.webp`} alt="" />
              </button>
            ))}
          </div>
          <div className="view-pick" role="group" aria-label="Where you watch from">
            {VIEWS.map(([id, name]) => <button key={id} aria-pressed={save.view === id} onClick={() => { tap("click"); update({ view: id }); }}>{name}</button>)}
          </div>
        </div>
        <p className="menu-more">
          <button onClick={() => onStart("endless")}>Endless nights</button>
          <button onClick={() => onStart("chill")}>No clock</button>
          <span>18+. AI plans your evening.</span>
        </p>
      </div>
      {(promise || earned.length > 0 || best) && (
        <aside className="menu-side">
          {promise && (
            <section className="note note-small">
              <p>Yesterday you promised: <strong>{promise.step}</strong></p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn btn-legit" onClick={() => update({ promise: { ...promise, kept: true }, kept: save.kept + 1 })}>I did it</button>
                <button className="btn btn-paper" onClick={() => onTimer(promise.step)}>2 minutes, now</button>
              </div>
            </section>
          )}
          {best ? <p className="menu-best">Best tonight: {best}</p> : null}
          {earned.length > 0 && <ul aria-label="Your stickers">{earned.map((id) => <li key={id} title={`${CHALLENGES[id].name}: ${CHALLENGES[id].text}`}><Sprite name={CHALLENGES[id].icon} size={24} /></li>)}</ul>}
        </aside>
      )}
    </main>
  );
}
