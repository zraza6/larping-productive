"use client";

import { useEffect, useRef } from "react";
import { HEROES, task } from "@/game/content";
import type { Run } from "./types";

/** You versus the thing. */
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/art/vs-${run.hero}-${run.task}.webp`} alt="" className="vs-picture" />
      <div className="vs-names">
        <p>{hero.name}</p>
        <i>vs</i>
        <p>{task(run.task).name}</p>
      </div>
      {run.night > 1 && <p className="vs-night">Night {run.night}</p>}
    </main>
  );
}
