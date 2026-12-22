"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "@/game/audio";
import { Sprite } from "../ui";
import type { Props } from "./types";

const LOOK = {
  grill: { raw: "patty-raw", good: "patty", bad: "patty-burnt", tool: "", sound: "sizzle" },
  bike: { raw: "bolt", good: "bolt", bad: "bolt", tool: "wrench", sound: "click" },
  plants: { raw: "", good: "clover", bad: "", tool: "can", sound: "scrub" },
  workout: { raw: "dumbbell", good: "dumbbell", bad: "dumbbell", tool: "", sound: "hit" },
};
const SPOTS_AT = {
  grill: [[34, 48], [50, 60], [66, 48]], bike: [[56, 24], [56, 57], [84, 66]], plants: [[24, 25], [50, 25], [76, 25]], workout: [[32, 66], [50, 66], [68, 66]],
};

export function Stop({ kind, onDone }: Props & { kind: keyof typeof LOOK }) {
  const look = LOOK[kind];
  const [zones] = useState(() => [0.2, 0.16, 0.12].map((w) => ({ w, at: 0.22 + Math.random() * 0.56 })));
  const [results, setResults] = useState<boolean[]>([]);
  const marker = useRef<HTMLDivElement>(null), pos = useRef(0), locked = useRef(false);
  const round = results.length;

  useEffect(() => {
    if (round >= 3) return;
    const t0 = performance.now(), speed = [0.62, 0.82, 1.05][round];
    let frame = requestAnimationFrame(function tick(now) {
      const t = (((now - t0) / 1000) * speed) % 2;
      pos.current = t < 1 ? t : 2 - t;
      if (marker.current) marker.current.style.left = `${pos.current * 100}%`;
      frame = requestAnimationFrame(tick);
    });
    locked.current = false;
    return () => cancelAnimationFrame(frame);
  }, [round]);

  const press = useCallback(() => {
    if (round >= 3 || locked.current) return;
    locked.current = true;
    const ok = Math.abs(pos.current - zones[round].at) <= zones[round].w / 2 + 0.012;
    void play(look.sound);
    void play(ok ? "good" : "bad");
    const next = [...results, ok];
    setTimeout(() => {
      setResults(next);
      if (next.length === 3) setTimeout(() => onDone(0.4 + next.filter(Boolean).length * 0.2), 800);
    }, 180);
  }, [look.sound, onDone, results, round, zones]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.code === "Space" || e.code === "KeyE" || e.code === "Enter") && !e.repeat) {
        e.preventDefault();
        press();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [press]);

  return (
    <button type="button" className="absolute inset-0 cursor-pointer" onPointerDown={press} aria-label="Now">
      {SPOTS_AT[kind].map(([x, y], i) => {
        const done = i < round, name = done ? (results[i] ? look.good : look.bad) : look.raw;
        return (
          <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
            {name && <Sprite key={name + done} name={name} size={kind === "grill" || kind === "workout" ? 118 : 54} className={done ? "flip" : ""} />}
            {done && kind !== "grill" && <Sprite name={results[i] ? "heart" : "bolt-z"} size={36} className="flip -ml-3" />}
            {!done && i === round && look.tool && <Sprite name={look.tool} size={92} className="wiggle absolute -top-10 left-4" />}
            {!done && i === round && !look.tool && <span className="ringed" />}
          </span>
        );
      })}
      {round < 3 && (
        <span className="absolute inset-x-[14%] bottom-[8%] h-6 rounded-md border-4 sm:h-8 border-ink bg-cream">
          <span className="absolute inset-y-0 bg-legit" style={{ left: `${(zones[round].at - zones[round].w / 2) * 100}%`, width: `${zones[round].w * 100}%` }} />
          <span ref={marker} className="absolute -top-2 -bottom-2 w-1.5 -translate-x-1/2 rounded bg-larp ring-2 ring-cream" />
        </span>
      )}
    </button>
  );
}
