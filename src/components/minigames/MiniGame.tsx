"use client";

import { chore, type ChoreId } from "@/game/content";
import { Cook } from "./Cook";
import { Scrub } from "./Scrub";
import { Sort } from "./Sort";
import { Stop } from "./Stop";
import type { Props } from "./types";

const SCENE: Partial<Record<ChoreId, string>> = {
  dishes: "sink", mirror: "mirror", laundry: "laundry", mail: "mail", grill: "grill", bike: "bike", plants: "plants", dinner: "fridge",
};
const HELP: Partial<Record<ChoreId, string>> = {
  dishes: "Rub the plates clean. Drag, or use the arrow keys.",
  mirror: "Wipe the glass. Drag, or use the arrow keys.",
  laundry: "Lights left, darks right. Swipe, tap a side, or use the arrow keys.",
  mail: "Real mail left, junk right. Swipe, tap a side, or use the arrow keys.",
  grill: "Flip when the marker is in the green. Tap, or press Space.",
  bike: "Tighten when the marker is in the green. Tap, or press Space.",
  plants: "Pour when the marker is in the green. Tap, or press Space.",
  dinner: "You have three things. Invent a dish.",
};

export default function MiniGame({ id, portrait, onDone, onQuit }: Props & { id: ChoreId; portrait: string; onQuit: () => void }) {
  const c = chore(id);
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-night/70">
      <div className="grid min-h-full place-items-center p-2 sm:p-4">
        <div role="dialog" aria-modal="true" aria-label={c.name} className="paper pop w-full max-w-[min(56rem,calc((100dvh-9rem)*1.78))] min-w-[min(100%,18rem)] !p-3 sm:!p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="font-display text-xl font-bold sm:text-2xl">{c.name}</h2>
            <button className="text-sm underline underline-offset-4" onClick={onQuit}>Leave it</button>
          </div>
          <div
            className={`stage relative w-full touch-none overflow-hidden rounded-md select-none ${c.play === "cook" ? "aspect-video max-sm:aspect-[4/5]" : "aspect-video"}`}
            style={{ backgroundImage: `url(/art/bg-${SCENE[id]}.webp)` }}
          >
            <div className="stage-units absolute inset-0">
              {c.play === "scrub" && <Scrub kind={id as "dishes" | "mirror"} portrait={portrait} onDone={onDone} />}
              {c.play === "sort" && <Sort kind={id as "laundry" | "mail"} onDone={onDone} />}
              {c.play === "stop" && <Stop kind={id as "grill" | "bike" | "plants"} onDone={onDone} />}
              {c.play === "cook" && <Cook onDone={onDone} />}
            </div>
          </div>
          <p className="mt-2 text-sm sm:text-base">{HELP[id]}</p>
        </div>
      </div>
    </div>
  );
}
