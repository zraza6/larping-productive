"use client";

import { useEffect, useRef, useState } from "react";
import { askMorning } from "@/game/ai";
import * as audio from "@/game/audio";
import { CHALLENGES, type ChallengeId, type Plan } from "@/game/content";
import { MAX_LEFT } from "@/game/engine";
import type { Facts, Verdict } from "@/game/house-rules";
import * as storage from "@/game/storage";
import { freshSeed, voiceOf, type Run } from "./types";
import { By, Count, Dialog, Film, Sprite, Stamp, Title, Typed } from "./ui";

export type Outcome = { won: boolean; score: number; vibes: number; left: number; stickers: ChallengeId[]; facts: Facts };

/** The big red button. Hit it like you mean it. */
export function Send({ onSent }: { onSent: () => void }) {
  const [hits, setHits] = useState(0), need = 5, done = useRef(false);
  const hit = useRef(() => {});
  useEffect(() => {
    hit.current = () => {
      if (done.current) return;
      void audio.play("hit");
      setHits(hits + 1);
      if (hits + 1 < need) return;
      done.current = true;
      void audio.play("good");
      setTimeout(onSent, 900);
    };
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat || !/^(Space|Enter|Key[ERF])/.test(e.code)) return;
      e.preventDefault();
      hit.current();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="send">
      <p className="font-display text-4xl font-black text-cream sm:text-7xl">{hits >= need ? "SENT!" : "SEND IT!"}</p>
      <button className="send-btn mt-auto" style={{ scale: `${1 + hits * 0.09}` }} onPointerDown={() => hit.current()} aria-label="Send it">
        <Sprite key={hits} name={hits % 2 || hits >= need ? "fx-pressed" : "fx-button"} size={230} className="slam" />
      </button>
      <div className="flex gap-2">{Array.from({ length: need }, (_, i) => <span key={i} className={`size-5 rounded-full border-4 border-ink ${i < hits ? "bg-legit-bright" : "bg-cream"}`} />)}</div>
    </div>
  );
}

export function Ending({ run, plan, outcome, touch, onNext, onMenu, onTimer }: {
  run: Run; plan: Plan; outcome: Outcome; touch: boolean; onNext: (run: Run) => void; onMenu: () => void; onTimer: (step: string) => void;
}) {
  const { won, score, vibes, left, stickers, facts } = outcome, total = run.total + score, voice = voiceOf(run.hero);
  const [said, setSaid] = useState<Verdict | null>(null);
  const [show, setShow] = useState(false);
  const [best, setBest] = useState(false);
  const [copied, setCopied] = useState(false);
  const once = useRef(false), started = useRef({ facts, plan, run, stickers, total, won });

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const s = started.current;
    storage.update({
      badges: [...new Set([...storage.load().badges, ...s.stickers])], promise: { task: s.plan.task, step: s.plan.steps[0], day: storage.today() },
    });
    const record = storage.recordScore(s.run.mode === "daily" ? `daily:${s.run.seed}` : s.run.mode, s.total);
    void askMorning(s.facts).then(setSaid);
    setTimeout(() => {
      setBest(record);
      setShow(true);
      void audio.play("stamp");
      setTimeout(() => void audio.play(s.won ? "good" : "bad"), 900);
    }, 2600);
  }, []);

  const over = run.mode === "endless" && left > MAX_LEFT;
  const share = async () => {
    const text = `LARPing Productive: ${won ? "I actually finished" : "I basically finished"} ${plan.name}.\n${total} real points, ${vibes} that only felt like it\n"${said?.reply ?? ""}"`;
    try {
      if (touch && navigator.share) await navigator.share({ text, url: location.origin });
      else await navigator.clipboard.writeText(`${text}\n${location.origin}`);
      setCopied(true);
    } catch {}
  };
  return (
    <div className="fixed inset-0 z-20 bg-night">
      {won || run.task === "project" ? <Film name={won ? "morning" : `midnight-${run.hero}`} /> : <Title hero={run.hero} task={run.task} />}
      {!show && <p className="film-title">{won ? "He's finished." : "Midnight."}</p>}
      {show && (
        <Dialog label="The morning after" wide clear>
          <div className="talk">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/${won ? "proud" : outcome.facts.larps.length > 1 ? "guru" : "tom"}-${run.hero}.webp`} alt="" />
            <div>
              <Stamp legit={won}>{won ? "Actually done" : "Basically done"}</Stamp>
              <p className="mt-2 min-h-14 text-lg leading-snug">{said && <Typed text={said.reply} high={voice === "f"} />}</p>
              {said && <By source={said.source} />}
              <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-1">
                <p className="font-display text-5xl leading-none font-black text-legit"><Count from={0} to={total} ms={1500} delay={1700} /><span className="ml-2 font-sans text-sm font-bold">{best ? "real, new best!" : "real points"}</span></p>
                {vibes > 0 && <p className="vibes"><Count from={vibes} to={0} ms={1500} delay={500} /> that only felt like it</p>}
              </div>
              {stickers.length > 0 && <ul className="mt-3 flex gap-2">{stickers.map((id) => <li key={id} title={CHALLENGES[id].text} className="flex items-center gap-1 rounded-full bg-parchment px-2 py-1 text-sm font-semibold"><Sprite name={CHALLENGES[id].icon} size={24} />{CHALLENGES[id].name}</li>)}</ul>}
            </div>
          </div>
          <div className="real-step mt-4">
            <div className="flex-1">
              <p className="text-sm font-bold">For real now:</p>
              <p className="font-display text-xl leading-tight font-black sm:text-2xl">{plan.steps[0]}</p>
            </div>
            <button className="btn btn-legit" onClick={() => onTimer(plan.steps[0])}>2 minutes, go</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {run.mode === "endless" && !over ? (
              <button className="btn btn-larp" onClick={() => onNext({ ...run, night: run.night + 1, left, total })}>{left ? `Next night (he keeps ${Math.ceil(left / 2)})` : "Next night"}</button>
            ) : (
              <button className="btn btn-larp" onClick={() => onNext({ ...run, night: 1, left: 0, total: 0, seed: run.mode === "daily" ? run.seed : freshSeed() })}>{over ? "Too much left. Again?" : "One more try"}</button>
            )}
            <button className="btn btn-paper" onClick={() => void share()}>{copied ? "Copied" : "Share"}</button>
            <button className="btn btn-paper" onClick={onMenu}>Menu</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
