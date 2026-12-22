"use client";

import { useEffect, useRef, useState } from "react";
import atlas from "@/game/atlas.json";
import { blip } from "@/game/audio";
import { TASKS, type HeroId, type TaskId } from "@/game/content";

const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;

/** A picture from the atlas. Inside a mini-game it scales with the stage, everywhere else `size` is in pixels. */
export function Sprite({ name, size, className = "" }: { name: string; size: number; className?: string }) {
  const [x, y, w, h] = RECTS[name] ?? RECTS.note;
  const s = size / Math.max(w, h), u = (n: number) => `calc(${(n * s).toFixed(2)} * var(--u, 1px))`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: u(w), height: u(h), backgroundImage: "url(/art/atlas.webp)", backgroundSize: `${u(atlas.w)} ${u(atlas.h)}`,
        backgroundPosition: `${u(-x)} ${u(-y)}`,
      }}
    />
  );
}

/** A character walking on the spot. */
export function Walker({ hero, size, row = 0 }: { hero: HeroId; size: number; row?: number }) {
  return (
    <span
      aria-hidden className="walker inline-block"
      style={{ width: size, height: size, backgroundImage: `url(/art/hero-${hero}.webp)`, "--w": `${size}px`, "--row": `${-row * size}px` } as React.CSSProperties}
    />
  );
}

export function Dialog({ children, wide = false, label, clear = false }: { children: React.ReactNode; wide?: boolean; label: string; clear?: boolean }) {
  return (
    <div className={`fixed inset-0 z-20 overflow-y-auto ${clear ? "" : "bg-night/55"}`}>
      <div className="grid min-h-full place-items-center p-3">
        <div role="dialog" aria-modal="true" aria-label={label} className={`paper pop w-full ${wide ? "max-w-3xl" : "max-w-xl"}`}>{children}</div>
      </div>
    </div>
  );
}

/** Text that types itself, with a small murmuring voice. */
export function Typed({ text, high = true }: { text: string; high?: boolean }) {
  const [shown, setShown] = useState({ text, n: 0 });
  const n = shown.text === text ? shown.n : 0;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setShown({ text, n: text.length }), 0);
      return () => clearTimeout(t);
    }
    let i = 0;
    const timer = setInterval(() => {
      i++;
      if (i % 3 === 1 && /[\p{L}\d]/u.test(text[i - 1] ?? "")) blip(high);
      setShown({ text, n: i });
      if (i >= text.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [text, high]);
  return (
    <span>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, n)}
        <span className="opacity-0">{text.slice(n)}</span>
      </span>
    </span>
  );
}

export const Stamp = ({ legit, children }: { legit: boolean; children: string }) => <p className={`stamp ${legit ? "text-legit" : "text-larp"}`}>{children}</p>;

/** Always say who answered: the model, or the rules we wrote for when it is not there. */
export const By = ({ source }: { source: "ai" | "rules" }) => (
  <p className="mt-1 text-xs opacity-70">{source === "ai" ? "Answered live by AI" : "Answered by the house rules"}</p>
);

/** Counts from one number to another. */
export function Count({ from, to, ms, delay = 0 }: { from: number; to: number; ms: number; delay?: number }) {
  const [value, setValue] = useState(from);
  useEffect(() => {
    let frame = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / ms)), e = 1 - (1 - k) ** 3;
      setValue(Math.round(from + (to - from) * e));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, ms, delay]);
  return <span className="tabular-nums">{value.toLocaleString("en")}</span>;
}

/** A short film behind whatever comes next. */
export function Film({ name }: { name: "morning" | `midnight-${HeroId}` }) {
  return <video className="film" src={`/video/${name}.mp4`} autoPlay muted playsInline preload="auto" aria-hidden tabIndex={-1} />;
}

/** Whoever you picked, standing in front of what they avoid tonight. The picture is there at once; the project also has a film. */
export function Title({ hero, task }: { hero: HeroId; task: TaskId }) {
  const src = `/art/key-${hero}-${task}.webp`;
  /** The last picture stays until the next one has really arrived. */
  const [shown, setShown] = useState(src), [here, setHere] = useState(src), [moving, setMoving] = useState("");
  useEffect(() => {
    for (const t of TASKS) new Image().src = `/art/key-${hero}-${t.id}.webp`;
  }, [hero]);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="film" src={shown} alt="" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} className={`film title-picture ${here === src ? "" : "is-off"}`} src={src} alt="" aria-hidden onLoad={() => setHere(src)} onTransitionEnd={() => setShown(src)} />
      {task === "project" && (
        <video
          key={hero} className={`film title-picture ${moving === hero ? "" : "is-off"}`} src={`/video/title-${hero}.mp4`} autoPlay muted playsInline loop preload="auto" aria-hidden tabIndex={-1}
          onPlaying={() => setMoving(hero)}
        />
      )}
    </>
  );
}

/** Two real minutes. The game ends where your actual evening starts. */
export function RealTimer({ step, onDone, onClose }: { step: string; onDone: () => void; onClose: () => void }) {
  const [left, setLeft] = useState(120);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const end = Date.now() + 120_000;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(timer);
        done.current();
      }
    }, 250);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-night p-6 text-center text-cream">
      <div className="max-w-xl">
        <Sprite name={left ? "boss-run0" : "boss-star"} size={110} className={left ? "wiggle" : ""} />
        <p className="mt-4 text-lg text-parchment">{left ? "This part is not a game." : "Two minutes. You started."}</p>
        <p className="mt-2 font-display text-3xl leading-tight font-bold sm:text-5xl">{step}</p>
        <p className="mt-6 font-display text-7xl font-bold tabular-nums sm:text-9xl">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
        <p className="mt-5 text-parchment">{left ? "You may leave this tab. For once, I won't judge." : "That was the hard part."}</p>
        <button className={`btn mt-6 ${left ? "btn-line" : "btn-gold"}`} onClick={onClose}>{left ? "Back" : "Done"}</button>
      </div>
    </div>
  );
}
