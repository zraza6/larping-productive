"use client";

import { useState } from "react";
import { askCritic } from "@/game/ai";
import { play } from "@/game/audio";
import { FOODS } from "@/game/content";
import { shuffle } from "@/game/engine";
import type { Review } from "@/game/judge";
import { Sprite, Typed } from "../ui";
import type { Props } from "./types";

export function Cook({ onDone }: Props) {
  const [items] = useState(() => shuffle(FOODS, Math.random).slice(0, 3));
  const [dish, setDish] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const serve = async () => {
    if (!dish.trim() || busy) return;
    setBusy(true);
    const r = await askCritic(items, dish.trim());
    setReview(r);
    setBusy(false);
    void play(r.stars >= 3 ? "good" : "bad");
  };
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-0 top-0 aspect-video">{items.map((i, n) => (
        <span key={i} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${[42, 53, 47][n]}%`, top: `${[41, 60, 78][n]}%` }}>
          <Sprite name={i} size={78} />
        </span>
      ))}</div>
      <div className="absolute inset-x-2 bottom-2 rounded-md bg-cream/95 p-3 text-ink sm:inset-x-auto sm:top-[6%] sm:right-[2%] sm:bottom-auto sm:w-[41%] sm:p-4">
        {!review ? (
          <form onSubmit={(e) => { e.preventDefault(); void serve(); }}>
            <label htmlFor="dish" className="block text-base font-semibold">{items.join(", ")}. What is for dinner?</label>
            <textarea
              id="dish" autoFocus rows={2} maxLength={160} value={dish} disabled={busy} placeholder="Name the dish"
              onChange={(e) => setDish(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void serve();
                }
              }}
              className="field mt-2"
            />
            <button className="btn btn-ink mt-2" disabled={!dish.trim() || busy}>{busy ? "Tasting…" : "Serve it"}</button>
          </form>
        ) : (
          <div>
            <p aria-label={`${review.stars} of 5 stars`} className="text-xl text-gold sm:text-3xl">{"★".repeat(review.stars)}<span className="opacity-30">{"★".repeat(5 - review.stars)}</span></p>
            <p className="mt-1 leading-snug"><Typed text={review.reply} high={false} /></p>
            <button className="btn btn-ink mt-2" autoFocus onClick={() => onDone(review.stars >= 4 ? 1 : 0.4 + review.stars * 0.12)}>Eat it</button>
          </div>
        )}
      </div>
    </div>
  );
}
