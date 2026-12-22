"use client";

import { goalText, marks, where, type Game, type Mark } from "@/game/engine";
import { H, ROOMS, UP, W, upstairs } from "@/game/world";
import { Sprite } from "./ui";

const FLOORS = [
  { name: "Downstairs and outside", image: "/art/plan-down.webp", x: 0, y: 0, w: W, h: H },
  { name: "Upstairs", image: "/art/plan-up.webp", ...UP },
];
const RED: Mark["kind"] = "larp";

/** The whole property on one sheet of paper: both floors, tonight's work, and what wants to stop you. The evening waits. */
export default function HouseMap({ g, hero, touch, onClose }: { g: Game; hero: string; touch: boolean; onClose: () => void }) {
  const all = marks(g), chores = all.filter((m) => m.kind === "chore"), helps = all.filter((m) => m.kind === "help");
  const goal = all.find((m) => m.kind === "goal"), other = goal && upstairs(goal) !== upstairs(g.player);
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-night/75">
      <div className="grid min-h-full place-items-center p-2 sm:p-3">
        <div role="dialog" aria-modal="true" aria-label="Map of the house" className="paper pop house-map">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <h2 className="font-display text-2xl font-black sm:text-3xl">Tonight</h2>
            <p className="now-line order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-0"><Sprite name={goal?.icon ?? "fx-star"} size={34} /><span>{goalText(g)}{other ? ` Take the stairs ${upstairs(g.player) ? "down" : "up"}.` : ""}</span></p>
            <button className="btn btn-legit" autoFocus onClick={onClose}>Back{!touch && " (M)"}</button>
          </div>
          <div className="floors">
            {FLOORS.map((f, i) => {
              const at = (p: { x: number; y: number }) => ({ left: `${((p.x - f.x) / f.w) * 100}%`, top: `${Math.min(98, ((p.y - f.y) / f.h) * 100)}%` });
              return (
                <figure key={f.name} style={{ flexGrow: f.w / f.h }}>
                  <div className="floor" style={{ aspectRatio: `${f.w} / ${f.h}`, backgroundImage: `url(${f.image})` }}>
                    {ROOMS.filter((r) => upstairs({ y: r.box[1] }) === (i === 1) && r.name !== "Front yard").map((r) => (
                      <span key={r.name} className="room-tag" style={at({ x: (r.box[0] + r.box[2]) / 2, y: r.box[1] + (r.box[3] - r.box[1]) * (r.name === "Upstairs" ? 0.24 : 0.14) })}>{r.name}</span>
                    ))}
                    {all.filter((m) => upstairs(m) === (i === 1)).map((m) => (
                      <span key={m.kind + m.name} title={m.name} className={`pin pin-${m.kind} ${m.done ? "is-done" : ""} ${m.missed ? "is-missed" : ""}`} style={at(m)}>
                        {m.kind === "you" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/art/face-${hero}.webp`} alt="You are here" />
                        ) : m.kind === "goal" ? null : m.kind === "boss" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src="/art/him-smug.webp" alt="" />
                        ) : <Sprite name={m.icon} size={24} />}
                        {m.kind === "you" && <b>You</b>}
                      </span>
                    ))}
                  </div>
                  <figcaption>{f.name}</figcaption>
                </figure>
              );
            })}
          </div>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
            <section>
              <h3 className="list-head text-legit">On your list</h3>
              <ul>
                {chores.map((c) => (
                  <li key={c.name} className="map-row"><Sprite name={c.icon} size={30} /><span className={c.done ? "line-through opacity-60" : ""}><b>{c.name}</b> {where(c)}</span>{(c.done || c.missed) && <Sprite name={c.done ? "fx-yes" : "fx-no"} size={24} />}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="list-head text-legit">Small helps</h3>
              <ul>
                {helps.map((c) => (
                  <li key={c.name} className="map-row"><Sprite name={c.icon} size={30} /><span className={c.done ? "line-through opacity-60" : ""}><b>{c.name}</b> {where(c)}</span></li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="list-head">Could also be fun</h3>
              <ul className="flex flex-wrap gap-1.5">
                {all.filter((m) => m.kind === RED).map((c) => <li key={c.name} title={c.name}><Sprite name={c.icon} size={42} /></li>)}
              </ul>
              <p className="mt-1 text-sm font-semibold">They wake up when you come close. {touch ? "Not now" : "Space"} pushes them back.</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
