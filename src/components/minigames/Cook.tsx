"use client";

import { useEffect, useRef, useState } from "react";
import { askChef } from "@/game/ai";
import { play } from "@/game/audio";
import { FOODS } from "@/game/content";
import { shuffle } from "@/game/engine";
import type { Dinner } from "@/game/house-rules";
import { By, Sprite, Typed } from "../ui";
import type { Props } from "./types";

const SHELF = [[42, 40], [54, 40], [42, 59], [54, 59], [42, 77], [54, 77]];

/** Throw three things in a pot. The AI has to call it dinner. */
export function Cook({ onDone }: Props) {
  const [items] = useState(() => shuffle(FOODS, Math.random).slice(0, 6));
  const [pot, setPot] = useState<string[]>([]);
  const [dinner, setDinner] = useState<Dinner | null>(null);
  const [drag, setDrag] = useState<{ item: string; dx: number; dy: number } | null>(null);
  const start = useRef({ x: 0, y: 0 });

  const add = (item: string) => {
    if (pot.length >= 3 || pot.includes(item)) return;
    const next = [...pot, item];
    setPot(next);
    void play("sizzle");
    if (next.length < 3) return;
    void askChef(next).then((d) => {
      setDinner(d);
      void play(d.stars >= 3 ? "good" : "bad");
    });
  };
  useEffect(() => {
    if (!dinner) return;
    const t = setTimeout(() => onDone(dinner.stars >= 4 ? 1 : 0.4 + dinner.stars * 0.12), 4200);
    return () => clearTimeout(t);
  }, [dinner, onDone]);

  return (
    <>
      {items.map((item, i) => {
        const moving = drag?.item === item;
        return pot.includes(item) ? null : (
          <button
            key={item} type="button" aria-label={`Throw in ${item}`} className="absolute -translate-x-1/2 -translate-y-full cursor-grab touch-none"
            style={{ left: `${SHELF[i][0]}%`, top: `${SHELF[i][1]}%`, transform: moving ? `translate(${drag.dx}px, ${drag.dy}px) scale(1.15)` : undefined, zIndex: moving ? 5 : 1 }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = { x: e.clientX, y: e.clientY };
              setDrag({ item, dx: 0, dy: 0 });
            }}
            onPointerMove={(e) => moving && setDrag({ item, dx: e.clientX - start.current.x, dy: e.clientY - start.current.y })}
            onPointerUp={() => {
              setDrag(null);
              // A tap is enough. Dragging to the pot is just more fun.
              if (drag && (Math.hypot(drag.dx, drag.dy) < 12 || drag.dx > 60)) add(item);
            }}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && add(item)}
          >
            <Sprite name={item} size={88} />
          </button>
        );
      })}
      <div className={`absolute right-[7%] bottom-[8%] ${pot.length === 3 && !dinner ? "boil" : ""}`}>
        <div className="flex justify-center">{pot.map((p) => <span key={p} className="drop -mb-3"><Sprite name={p} size={58} /></span>)}</div>
        <Sprite name="fx-pot" size={220} />
        <p className="sign !static mt-1 text-center">{pot.length}/3</p>
      </div>
      {dinner && (
        <div className="absolute inset-x-[4%] top-[6%] rounded-lg border-4 border-ink bg-cream/95 p-2 text-center text-ink sm:p-4">
          <p className="font-display text-base leading-tight font-bold sm:text-3xl">{dinner.dish}</p>
          <p aria-label={`${dinner.stars} of 5 stars`} className="text-xl leading-none text-gold sm:text-4xl">{"★".repeat(dinner.stars)}<span className="opacity-25">{"★".repeat(5 - dinner.stars)}</span></p>
          <p className="text-xs sm:text-lg"><Typed text={dinner.reply} high={false} /></p>
          <By source={dinner.source} />
</div>
      )}
    </>
  );
}
