"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answersFor, askJudge } from "@/game/ai";
import * as audio from "@/game/audio";
import type { HeroId } from "@/game/content";
import { answersLocally, type Answers, type Facts, type Verdict } from "@/game/house-rules";
import { voiceOf } from "./types";
import { By, Dialog, Sprite, Stamp, Typed } from "./ui";

const SECONDS = 12;
type Listener = {
  lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null;
};
type Speech = { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };

/** Tomorrow You phones. Tap the honest answer, or say it out loud. No typing. */
export default function Call({ hero, facts, onDone }: { hero: HeroId; facts: Facts; onDone: (legit: boolean) => void }) {
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [heard, setHeard] = useState<"" | "listening" | "thinking">("");
  const [canTalk] = useState(() => !!((window as Speech).SpeechRecognition ?? (window as Speech).webkitSpeechRecognition));
  const [first] = useState(facts);
  const settled = useRef(false), voice = voiceOf(hero), ear = useRef<Listener | null>(null);

  const settle = useCallback((v: Verdict) => {
    if (settled.current) return;
    settled.current = true;
    ear.current?.abort();
    setVerdict(v);
    void audio.play("stamp");
    // The second larp of an evening does not get applause any more.
    const again = !v.legit && first.thrown + first.larps.length > 3;
    setTimeout(() => void audio.play(`${v.legit ? "legit" : again ? "repeat" : "larp"}-${voice}`), 300);
  }, [first, voice]);

  useEffect(() => {
    let live = true;
    void answersFor(first).then((a) => live && setAnswers(a));
    return () => {
      live = false;
      ear.current?.abort();
    };
  }, [first]);
  // Silence is an answer too.
  useEffect(() => {
    if (!answers || verdict || heard) return;
    const t = setTimeout(() => settle({ legit: false, reply: "Silence. Also an answer.", source: "rules" }), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [answers, heard, settle, verdict]);

  const talk = () => {
    const Ear = (window as Speech).SpeechRecognition ?? (window as Speech).webkitSpeechRecognition;
    if (!Ear || heard) return;
    const e = new Ear();
    let said = "";
    ear.current = e;
    e.lang = navigator.language || "en-US";
    e.interimResults = false;
    e.maxAlternatives = 1;
    e.onresult = (r) => (said = r.results[0]?.[0]?.transcript ?? "");
    e.onerror = () => (said = "");
    e.onend = () => {
      if (settled.current) return;
      if (!said) return setHeard("");
      setHeard("thinking");
      void askJudge(said, first).then(settle);
    };
    setHeard("listening");
    e.start();
  };

  const options = (answers ?? answersLocally(first)).options;
  return (
    <Dialog label="Tomorrow You is calling" wide>
      <div className="talk">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/art/tom-${hero}.webp`} alt="" className={verdict ? "" : "ringing"} />
        <div>
          {verdict ? (
            <>
              <Stamp legit={verdict.legit} />
              <p className="mt-3 min-h-14 text-xl leading-snug"><Typed text={verdict.reply} high={voice === "f"} /></p>
              <By source={verdict.source} />
              <button className={`btn mt-3 ${verdict.legit ? "btn-legit" : "btn-larp"}`} autoFocus onClick={() => onDone(verdict.legit)}>Hang up</button>
            </>
          ) : (
            <>
              <h2 className="font-display text-xl leading-tight font-black sm:text-3xl">So what did we actually do tonight?</h2>
              <p className="mt-1 text-sm">
                {!answers ? "Ringing…" : `Tap the honest one. ${answers.source === "ai" ? "AI just wrote these about your evening." : ""}`}
              </p>
              <div className="timebar mt-2">{answers && !heard && <div style={{ animationDuration: `${SECONDS}s` }} />}</div>
              <div className={`mt-3 grid gap-2 ${answers && !heard ? "" : "pointer-events-none opacity-60"}`}>
                {options.map((o) => (
                  <button key={o.text} className="answer" onClick={() => settle({ ...o, source: answers!.source })}>{answers ? o.text : "…"}</button>
                ))}
              </div>
              {canTalk && (
                <button className={`btn btn-paper mt-3 inline-flex items-center gap-2 ${heard === "listening" ? "is-listening" : ""}`} onClick={talk} disabled={!answers || heard === "thinking"}>
                  <Sprite name="fx-mic" size={26} />{heard === "listening" ? "Listening…" : heard === "thinking" ? "Hmm…" : "Or say it yourself"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
