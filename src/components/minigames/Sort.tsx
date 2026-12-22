"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { play } from "@/game/audio";
import { shuffle } from "@/game/engine";
import { Sprite } from "../ui";
import { Progress } from "./Progress";
import type { Props } from "./types";

const PILES = {
  laundry: { left: ["tshirt", "socks", "towel", "shirt", "briefs", "pillow"], right: ["tshirt-d", "trousers", "sweater", "hoodie", "socks-d", "cap"], names: ["Lights", "Darks"] },
  mail: { left: ["letter", "bill", "postcard", "parcel"], right: ["flyer", "brochure"], names: ["Keep", "Junk"] },
  closet: { left: ["socks", "tshirt", "briefs", "towel", "socks-d"], right: ["shirt", "trousers", "hoodie", "sweater"], names: ["Drawer", "Hanger"] },
};

export function Sort({ kind, onDone }: Props & { kind: keyof typeof PILES }) {
  const pile = PILES[kind];
  const [items] = useState(() => {
    const pick = (list: string[], n: number) => shuffle([...list, ...list], Math.random).slice(0, n);
    return shuffle([...pick(pile.left, 5).map((s) => ({ s, left: true })), ...pick(pile.right, 5).map((s) => ({ s, left: false }))], Math.random);
  });
  const [at, setAt] = useState(0);
  const [drag, setDrag] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<"" | "good" | "bad">("");
  const start = useRef<number | null>(null);
  const over = at >= items.length;

  const throwTo = useCallback((left: boolean | null) => {
    if (over) return;
    const right = left !== null && items[at].left === left;
    setFlash(right ? "good" : "bad");
    void play(right ? "ping" : "hit");
    if (!right) setMistakes(mistakes + 1);
    setDrag(0);
    start.current = null;
    setAt(at + 1);
    if (at + 1 >= items.length) setTimeout(() => onDone(Math.max(0.3, 1 - (mistakes + (right ? 0 : 1)) * 0.15)), 700);
  }, [at, items, mistakes, onDone, over]);

  // Each thing only waits so long, and the pile gets impatient.
  useEffect(() => {
    if (over) return;
    const t = setTimeout(() => throwTo(null), 3400 - at * 120);
    return () => clearTimeout(t);
  }, [at, over, throwTo]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") throwTo(true);
      if (e.code === "ArrowRight" || e.code === "KeyD") throwTo(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [throwTo]);

  return (
    <div
      className="absolute inset-0 cursor-grab"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientX;
      }}
      onPointerMove={(e) => start.current !== null && setDrag(e.clientX - start.current)}
      onPointerUp={(e) => {
        if (start.current === null) return;
        const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width;
        if (Math.abs(drag) > 45) throwTo(drag < 0);
        else if (x < 0.32 || x > 0.68) throwTo(x < 0.5);
        else {
          start.current = null;
          setDrag(0);
        }
      }}
    >
      <span className="sign left-[3%]">{pile.names[0]}</span>
      <span className="sign right-[3%]">{pile.names[1]}</span>
      {!over && (
        <div key={at} className="absolute top-[42%] left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ marginLeft: drag }}>
          <div className="drop" style={{ rotate: `${drag / 14}deg` }}>
            <Sprite name={items[at].s} size={150} className="drop-shadow-lg" />
          </div>
          <div className="mx-auto mt-3 h-2 w-28 overflow-hidden rounded-full bg-ink/40">
            <div className="shrink h-full bg-cream" style={{ animationDuration: `${3400 - at * 120}ms` }} />
          </div>
        </div>
      )}
      {flash && <span key={`${at}${flash}`} className={`flash ${flash === "good" ? "bg-legit" : "bg-larp"}`}>{flash === "good" ? "Yes" : "Nope"}</span>}
      <Progress value={at / items.length} />
    </div>
  );
}
