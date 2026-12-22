"use client";

import { useEffect, useRef } from "react";
import { HEROES, task } from "@/game/content";
import type { Run } from "./types";
import { Sprite } from "./ui";

/** You versus the thing. Also the whole tutorial, in two pictures. */
export default function Versus({ run, ready, onGo }: { run: Run; ready: boolean; onGo: () => void }) {
  const go = useRef(onGo);
  useEffect(() => {
    go.current = onGo;
  });
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => go.current(), 2600);
    const key = (e: KeyboardEvent) => (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") && go.current();
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, [ready]);
  const hero = HEROES.find((h) => h.id === run.hero)!;
  return (
    <main className="versus" onPointerDown={() => ready && onGo()}>
      <div className="vs-side vs-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/art/face-${run.hero}.webp`} alt="" />
        <p>{hero.name}</p>
      </div>
      <div className="vs-side vs-right">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/him-angry.webp" alt="" className="vs-boss" />
        <p>{task(run.task).name}</p>
      </div>
      <p className="vs-word">VS</p>
      <div className="vs-rules">
        <p className="bg-legit"><Sprite name="fx-yes" size={40} /><strong>LEGIT</strong> hurts him</p>
        <p className="bg-larp"><Sprite name="fx-mask" size={40} /><strong>LARP</strong> feeds him</p>
      </div>
      {run.night > 1 && <p className="vs-night">Night {run.night}</p>}
    </main>
  );
}
