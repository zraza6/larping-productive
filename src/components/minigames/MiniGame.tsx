"use client";

import { chore, type ChoreId } from "@/game/content";
import { Sprite } from "../ui";
import { Cook } from "./Cook";
import { Scrub } from "./Scrub";
import { Sort } from "./Sort";
import { Stop } from "./Stop";
import type { Props } from "./types";

const SCENE: Partial<Record<ChoreId, string>> = {
  dishes: "sink", mirror: "mirror", laundry: "laundry", mail: "mail", grill: "grill", bike: "bike", plants: "plants", dinner: "fridge", closet: "closet", workout: "gym",
};
/** Three words or fewer. The picture does the rest. */
const HELP: Partial<Record<ChoreId, string>> = {
  dishes: "RUB!", mirror: "WIPE!", laundry: "LEFT OR RIGHT?", mail: "KEEP OR JUNK?", grill: "FLIP IN GREEN!", bike: "TIGHTEN IN GREEN!",
  plants: "POUR IN GREEN!", dinner: "THROW 3 IN!", closet: "DRAWER OR HANGER?", workout: "LIFT IN GREEN!",
};

export default function MiniGame({ id, portrait, onDone, onQuit }: Props & { id: ChoreId; portrait: string; onQuit: () => void }) {
  const c = chore(id);
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-night/70">
      <div className="grid min-h-full place-items-center p-2 sm:p-4">
        <div role="dialog" aria-modal="true" aria-label={c.name} className="paper pop w-full max-w-[min(60rem,calc((100dvh-6rem)*1.78))] min-w-[min(100%,18rem)] !border-legit !p-2 sm:!p-3">
          <div className="mb-2 flex items-center gap-2 sm:gap-3">
            <Sprite name="fx-yes" size={34} />
            <h2 className="font-display text-xl font-black tracking-wide text-legit sm:text-3xl">{HELP[id]}</h2>
            <button className="ml-auto text-sm underline underline-offset-4" onClick={onQuit}>Leave</button>
          </div>
          <div className="stage relative aspect-video w-full touch-none overflow-hidden rounded-md select-none" style={{ backgroundImage: `url(/art/bg-${SCENE[id]}.webp)` }}>
            <div className="stage-units absolute inset-0">
              {c.play === "scrub" && <Scrub kind={id as "dishes" | "mirror"} portrait={portrait} onDone={onDone} />}
              {c.play === "sort" && <Sort kind={id as "laundry" | "mail" | "closet"} onDone={onDone} />}
              {c.play === "stop" && <Stop kind={id as "grill" | "bike" | "plants" | "workout"} onDone={onDone} />}
              {c.play === "cook" && <Cook onDone={onDone} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
