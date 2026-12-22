"use client";

import { useEffect, useRef, useState } from "react";
import atlas from "@/game/atlas.json";
import { blip } from "@/game/audio";
import type { Verdict } from "@/game/judge";

const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;

/** A picture from the atlas. Inside a mini-game it scales with the stage, everywhere else size is in pixels. */
export function Sprite({ name, size, className = "" }: { name: string; size: number; className?: string }) {
  const [x, y, w, h] = RECTS[name] ?? RECTS.note;
  const s = size / Math.max(w, h), u = (n: number) => `calc(${(n * s).toFixed(2)} * var(--u, 1px))`;
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: u(w), height: u(h), backgroundImage: "url(/art/atlas.webp)",
        backgroundSize: `${u(atlas.w)} ${u(atlas.h)}`, backgroundPosition: `${u(-x)} ${u(-y)}`,
      }}
    />
  );
}

export function Dialog({ children, wide = false, label }: { children: React.ReactNode; wide?: boolean; label: string }) {
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-night/55">
      <div className="grid min-h-full place-items-center p-3">
        <div role="dialog" aria-modal="true" aria-label={label} className={`paper pop w-full ${wide ? "max-w-3xl" : "max-w-xl"}`}>
          {children}
        </div>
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

export function Stamp({ legit }: { legit: boolean }) {
  return <p className={`stamp ${legit ? "text-legit" : "text-larp"}`}>{legit ? "LEGIT" : "LARP"}</p>;
}

export function Confess({ question, busy, onSay }: { question: string; busy: boolean; onSay: (text: string) => void }) {
  const [text, setText] = useState("");
  const send = () => {
    if (text.trim() && !busy) onSay(text.trim());
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor="confess" className="block text-lg leading-snug">&quot;{question}&quot;</label>
      <textarea
        id="confess" autoFocus rows={3} maxLength={280} value={text} disabled={busy} placeholder="I…"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        className="field mt-3"
      />
      <div className="mt-2 flex items-center gap-3">
        <button className="btn btn-ink" disabled={!text.trim() || busy}>{busy ? "Tomorrow You is thinking…" : "Say it"}</button>
        <span className="text-sm opacity-70">Honest beats impressive.</span>
      </div>
    </form>
  );
}

export function Reply({ verdict, high }: { verdict: Verdict; high: boolean }) {
  return (
    <div>
      <Stamp legit={verdict.legit} />
      <p className="mt-3 min-h-14 text-lg leading-snug"><Typed text={verdict.reply} high={high} /></p>
      <p className="mt-1 text-xs opacity-60">{verdict.source === "ai" ? "Judged by AI" : "Judged by house rules"}</p>
    </div>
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
        <p className="text-lg text-parchment">{left ? "This part is not a game. Go and do it:" : "Two minutes. You started."}</p>
        <p className="mt-3 font-display text-3xl leading-tight font-bold sm:text-5xl">{step}</p>
        <p className="mt-8 font-display text-7xl font-bold tabular-nums sm:text-9xl">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </p>
        <p className="mt-6 text-parchment">
          {left ? "You may leave this tab. For once, the game will not judge you." : "That was the hard part. Keep going, or stop proud. Both count."}
        </p>
        <button className={`btn mt-6 ${left ? "btn-line" : "btn-gold"}`} onClick={onClose}>{left ? "Back" : "Done"}</button>
      </div>
    </div>
  );
}
