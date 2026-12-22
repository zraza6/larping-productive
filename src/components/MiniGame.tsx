"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { askCritic } from "@/game/ai";
import atlas from "@/game/atlas.json";
import { play } from "@/game/audio";
import { FOODS, chore, type ChoreId } from "@/game/content";
import { shuffle } from "@/game/engine";
import type { Review } from "@/game/judge";
import { Sprite, Typed } from "./ui";

type Props = { onDone: (quality: number) => void };
const RECTS = atlas.rects as unknown as Record<string, [number, number, number, number]>;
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
            className="relative aspect-video w-full touch-none overflow-hidden rounded-md bg-cover bg-center select-none"
            style={{ backgroundImage: `url(/art/bg-${SCENE[id]}.webp)` }}
          >
            {c.play === "scrub" && <Scrub kind={id as "dishes" | "mirror"} portrait={portrait} onDone={onDone} />}
            {c.play === "sort" && <Sort kind={id as "laundry" | "mail"} onDone={onDone} />}
            {c.play === "stop" && <Stop kind={id as "grill" | "bike" | "plants"} onDone={onDone} />}
            {c.play === "cook" && <Cook onDone={onDone} />}
          </div>
          <p className="mt-2 text-sm sm:text-base">{HELP[id]}</p>
        </div>
      </div>
    </div>
  );
}

const SW = 640, SH = 360;

function Scrub({ kind, portrait, onDone }: Props & { kind: "dishes" | "mirror"; portrait: string }) {
  const base = useRef<HTMLCanvasElement>(null), dirt = useRef<HTMLCanvasElement>(null), tool = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [share, setShare] = useState(0);
  const rounds = kind === "dishes" ? 3 : 1;
  const finish = useRef(onDone);
  const began = useRef(0);
  useEffect(() => {
    finish.current = onDone;
  });

  useEffect(() => {
    const d = dirt.current?.getContext("2d", { willReadFrequently: false }), b = base.current?.getContext("2d"), stage = dirt.current;
    if (!d || !b || !stage) return;
    if (!began.current) began.current = performance.now();
    const circle = kind === "dishes", cx = 320, cy = 205, r = 122, brush = circle ? 34 : 40;
    const points: { x: number; y: number; done: boolean }[] = [];
    for (let x = 100; x <= 540; x += 18) {
      for (let y = 80; y <= 330; y += 18) {
        if (circle ? Math.hypot(x - cx, y - cy) < r - 14 : x > 112 && x < 528 && y > 88 && y < 292) points.push({ x, y, done: false });
      }
    }
    let live = true, last = 0, scrubbed = 0;
    d.globalCompositeOperation = "source-over";
    d.clearRect(0, 0, SW, SH);
    b.clearRect(0, 0, SW, SH);
    const splash = (n: number, colors: string[]) => {
      for (let i = 0; i < n; i++) {
        const p = points[Math.floor(Math.random() * points.length)];
        d.fillStyle = colors[i % colors.length];
        d.beginPath();
        d.ellipse(p.x, p.y, 10 + Math.random() * 20, 7 + Math.random() * 12, Math.random() * 3, 0, Math.PI * 2);
        d.fill();
      }
    };
    if (circle) {
      const img = new Image();
      img.onload = () => {
        if (!live) return;
        const put = (c: CanvasRenderingContext2D, name: string) => {
          const [x, y, w, h] = RECTS[name];
          c.drawImage(img, x, y, w, h, cx - r, cy - r, r * 2, r * 2);
        };
        put(b, "plate");
        put(d, "plate-d");
        splash(8 + round * 4, ["rgba(122,59,46,.75)", "rgba(176,141,87,.8)", "rgba(90,70,40,.7)"]);
      };
      img.src = "/art/atlas.webp";
    } else {
      d.fillStyle = "rgba(205,196,174,.97)";
      d.fillRect(100, 78, 440, 224);
      splash(46, ["rgba(236,230,212,.8)", "rgba(178,168,146,.6)", "rgba(250,246,234,.7)"]);
    }
    const wipe = (x: number, y: number) => {
      d.globalCompositeOperation = "destination-out";
      d.beginPath();
      d.arc(x, y, brush, 0, Math.PI * 2);
      d.fill();
      let fresh = 0;
      for (const p of points) {
        if (!p.done && Math.hypot(p.x - x, p.y - y) < brush) {
          p.done = true;
          fresh++;
        }
      }
      if (tool.current) {
        tool.current.style.left = `${(x / SW) * 100}%`;
        tool.current.style.top = `${(y / SH) * 100}%`;
      }
      if (!fresh) return;
      scrubbed += fresh;
      if (scrubbed > 14) {
        scrubbed = 0;
        void play("scrub");
      }
      const s = points.filter((p) => p.done).length / points.length;
      setShare(s);
      if (s > 0.93 && live) {
        live = false;
        d.clearRect(0, 0, SW, SH);
        void play("good");
        setTimeout(() => {
          setShare(0);
          if (round + 1 < rounds) setRound(round + 1);
          else finish.current(performance.now() - began.current < 20000 ? 1 : 0.7);
        }, kind === "mirror" ? 1500 : 450);
      }
    };
    const at = { x: 320, y: 60 }, keys = new Set<string>();
    const move = (e: PointerEvent) => {
      if (!live) return;
      const box = stage.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * SW, y = ((e.clientY - box.top) / box.height) * SH;
      // Fill the gaps when the pointer moves fast.
      const steps = Math.min(12, Math.ceil(Math.hypot(x - at.x, y - at.y) / 18)) || 1, sx = at.x, sy = at.y;
      const jump = e.type === "pointerdown";
      for (let i = jump ? steps : 1; i <= steps && live; i++) wipe(sx + ((x - sx) * i) / steps, sy + ((y - sy) * i) / steps);
      at.x = x;
      at.y = y;
    };
    const down = (e: KeyboardEvent) => {
      if (/^(Arrow|Key[WASD])/.test(e.code)) {
        e.preventDefault();
        keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dx = Number(keys.has("ArrowRight") || keys.has("KeyD")) - Number(keys.has("ArrowLeft") || keys.has("KeyA"));
      const dy = Number(keys.has("ArrowDown") || keys.has("KeyS")) - Number(keys.has("ArrowUp") || keys.has("KeyW"));
      if ((dx || dy) && live) {
        at.x = Math.max(90, Math.min(550, at.x + dx * 430 * dt));
        at.y = Math.max(60, Math.min(330, at.y + dy * 430 * dt));
        wipe(at.x, at.y);
      }
      frame = requestAnimationFrame(tick);
    });
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", move);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [kind, round, rounds]);

  return (
    <>
      {kind === "mirror" && (
        <div className="absolute overflow-hidden" style={{ left: "15.8%", top: "21.6%", width: "68.4%", height: "62%", background: "linear-gradient(120deg,#cfd6c8,#eef0e2 45%,#c9cfc0)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={portrait} alt="Your reflection" className="absolute bottom-0 left-1/2 h-[104%] max-w-none -translate-x-1/2 -scale-x-100" />
        </div>
      )}
      <canvas ref={base} width={SW} height={SH} className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas ref={dirt} width={SW} height={SH} className="absolute inset-0 h-full w-full cursor-none" />
      <div ref={tool} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: "16%" }}>
        <Sprite name={kind === "dishes" ? "sponge" : "towel"} size={74} />
      </div>
      <Progress value={(round + share) / rounds} />
    </>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-[12%] bottom-[3%] h-3 overflow-hidden rounded-full border-2 border-ink bg-cream/70">
      <div className="h-full bg-legit" style={{ width: `${Math.min(1, value) * 100}%` }} />
    </div>
  );
}

const PILES = {
  laundry: { left: ["tshirt", "socks", "towel", "shirt", "briefs", "pillow"], right: ["tshirt-d", "trousers", "sweater", "hoodie", "socks-d", "cap"], names: ["Lights", "Darks"] },
  mail: { left: ["letter", "bill", "postcard", "parcel"], right: ["flyer", "brochure"], names: ["Keep", "Junk"] },
};

function Sort({ kind, onDone }: Props & { kind: "laundry" | "mail" }) {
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

const LOOK = {
  grill: { raw: "patty-raw", good: "patty", bad: "patty-burnt", tool: "", sound: "sizzle" },
  bike: { raw: "bolt", good: "bolt", bad: "bolt", tool: "wrench", sound: "click" },
  plants: { raw: "", good: "clover", bad: "", tool: "can", sound: "scrub" },
};
const SPOTS_AT = {
  grill: [[34, 48], [50, 60], [66, 48]], bike: [[56, 24], [56, 57], [84, 66]], plants: [[24, 25], [50, 25], [76, 25]],
};

function Stop({ kind, onDone }: Props & { kind: "grill" | "bike" | "plants" }) {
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
            {name && <Sprite key={name + done} name={name} size={kind === "grill" ? 118 : 54} className={done ? "flip" : ""} />}
            {done && kind !== "grill" && <Sprite name={results[i] ? "heart" : "bolt-z"} size={36} className="flip -ml-3" />}
            {!done && i === round && look.tool && <Sprite name={look.tool} size={92} className="wiggle absolute -top-10 left-4" />}
            {!done && i === round && kind === "grill" && <span className="ringed" />}
          </span>
        );
      })}
      {round < 3 && (
        <span className="absolute inset-x-[14%] bottom-[8%] h-8 rounded-md border-4 border-ink bg-cream">
          <span className="absolute inset-y-0 bg-legit" style={{ left: `${(zones[round].at - zones[round].w / 2) * 100}%`, width: `${zones[round].w * 100}%` }} />
          <span ref={marker} className="absolute -top-2 -bottom-2 w-1.5 -translate-x-1/2 rounded bg-larp ring-2 ring-cream" />
        </span>
      )}
    </button>
  );
}

function Cook({ onDone }: Props) {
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
      {items.map((i, n) => (
        <span key={i} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${[42, 53, 47][n]}%`, top: `${[41, 60, 78][n]}%` }}>
          <Sprite name={i} size={78} />
        </span>
      ))}
      <div className="absolute top-[6%] right-[2%] w-[41%] rounded-md bg-cream/95 p-2 text-ink sm:p-4">
        {!review ? (
          <form onSubmit={(e) => { e.preventDefault(); void serve(); }}>
            <label htmlFor="dish" className="block text-xs font-semibold sm:text-base">{items.join(", ")}. What is for dinner?</label>
            <textarea
              id="dish" autoFocus rows={2} maxLength={160} value={dish} disabled={busy} placeholder="Name the dish"
              onChange={(e) => setDish(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void serve();
                }
              }}
              className="field mt-1 !p-1.5 text-sm sm:mt-2 sm:!p-3 sm:text-base"
            />
            <button className="btn btn-ink mt-1 !px-3 !py-1.5 text-sm sm:mt-2 sm:text-base" disabled={!dish.trim() || busy}>{busy ? "Tasting…" : "Serve it"}</button>
          </form>
        ) : (
          <div>
            <p aria-label={`${review.stars} of 5 stars`} className="text-xl text-gold sm:text-3xl">{"★".repeat(review.stars)}<span className="opacity-30">{"★".repeat(5 - review.stars)}</span></p>
            <p className="mt-1 text-xs leading-snug sm:text-base"><Typed text={review.reply} high={false} /></p>
            <button className="btn btn-ink mt-2 !px-3 !py-1.5 text-sm sm:text-base" autoFocus onClick={() => onDone(review.stars >= 4 ? 1 : 0.4 + review.stars * 0.12)}>Eat it</button>
          </div>
        )}
      </div>
    </div>
  );
}
