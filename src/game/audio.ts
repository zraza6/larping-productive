/** Small sound engine: one-shots, loops and two music tracks that cross-fade. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const loops = new Map<string, { gain: GainNode; pan: StereoPannerNode; src: AudioBufferSourceNode | null; target: number }>();
let voice: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let muted = false;

/** How loud a sound may be next to the others. The files themselves are brought to one level first. */
const VOLUME: Record<string, number> = {
  click: 0.2, step: 0.13, "step-grass": 0.12, "step-tile": 0.14, "step-stone": 0.13, "car-door": 0.4, "car-brake": 0.4, "boss-land": 0.6, "type-line": 0.3, coffee: 0.4, drawer: 0.42, "map-open": 0.28, "dog-happy": 0.3, "cat-purr": 0.35, ping: 0.3, alarm: 0.42, hit: 0.42, bad: 0.34, good: 0.4, notnow: 0.3, stamp: 0.32, fanfare: 0.42, ring: 0.5, stairs: 0.4, power: 0.5, truck: 0.45, bark: 0.45, meow: 0.42, scrub: 0.32, sizzle: 0.4,
  "boss-laugh": 0.55, "boss-angry": 0.5, "boss-scared": 0.5,
};
/** Things in the house and the creature take turns, so they never talk over each other. */
const TURNS = /^(boss-|lure-)|^(tv|fridge|mirror|ring)$/;
/** Nothing rings, rattles or plays longer than this many seconds. */
const LONGEST: Record<string, number> = { alarm: 1.3, coffee: 2.6, "map-open": 1.1, "car-brake": 2.4, ping: 0.9, ring: 3, "lure-piano": 3.2, "lure-treadmill": 2.2, "lure-playlist": 2.6 };
const LEVEL = 0.2;

/** Where a recording really starts, and how much louder it has to be to sit next to the others. */
const measured = new WeakMap<AudioBuffer, { start: number; gain: number }>();
function measure(b: AudioBuffer) {
  let m = measured.get(b);
  if (m) return m;
  const d = b.getChannelData(0), rate = b.sampleRate, part = Math.floor(rate * 0.2);
  let peak = 0.001, loud = 0.001, first = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  while (first < d.length - 1 && Math.abs(d[first]) < peak * 0.06) first++;
  for (let i = 0; i < Math.max(1, d.length - part); i += part >> 2) {
    let sum = 0;
    for (let j = i; j < Math.min(d.length, i + part); j++) sum += d[j] * d[j];
    loud = Math.max(loud, Math.sqrt(sum / part));
  }
  m = { start: Math.max(0, first / rate - 0.012), gain: Math.min(LEVEL / loud, 1.6 / peak) };
  measured.set(b, m);
  return m;
}

/** The end of a loop fades into its own beginning, so you never hear where it starts again. */
function seamless(b: AudioBuffer): AudioBuffer {
  const fade = Math.floor(b.sampleRate * Math.min(1.5, b.duration / 5)), n = b.length - fade, out = ctx!.createBuffer(b.numberOfChannels, n, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const from = b.getChannelData(c), to = out.getChannelData(c);
    to.set(from.subarray(0, n));
    for (let i = 0; i < fade; i++) to[i] = from[i] * Math.sin((i / fade) * Math.PI * 0.5) + from[n + i] * Math.cos((i / fade) * Math.PI * 0.5);
  }
  return out;
}

function fetchBuffer(name: string): Promise<AudioBuffer | null> {
  let b = buffers.get(name);
  if (!b) {
    b = fetch(`/audio/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ctx!.decodeAudioData(data))
      .catch(() => null);
    buffers.set(name, b);
  }
  return b;
}

/** Browsers only allow sound after a click or key press, so call this from one. */
export function unlock() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return;
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    for (const n of ["click", "step", "step-stone", "car-door", "boss-land", "ping", "alarm", "hit", "notnow", "good", "bad", "stamp", "fanfare", "ring", "boss-laugh"]) void fetchBuffer(n);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function setMuted(value: boolean) {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05);
}

export function suspend(paused: boolean) {
  if (!ctx) return;
  if (paused) void ctx.suspend();
  else void ctx.resume();
}

/** `pan` goes from -1, your left ear, to 1. */
export async function play(name: string, pan = 0) {
  if (name === "horn") return horn();
  if (!ctx || !master) return;
  const buffer = await fetchBuffer(name);
  if (!buffer || !ctx || !master) return;
  const turn = TURNS.test(name), { start, gain: level } = measure(buffer), now = ctx.currentTime, loud = level * (VOLUME[name] ?? 0.42);
  if (turn && voice) {
    voice.gain.gain.setTargetAtTime(0, now, 0.04);
    voice.src.stop(now + 0.25);
  }
  const src = ctx.createBufferSource(), gain = ctx.createGain(), length = LONGEST[name];
  src.buffer = buffer;
  gain.gain.value = loud;
  // The same thing never sounds exactly the same twice.
  if (!turn) src.playbackRate.value = name.startsWith("step") || name === "click" ? 0.88 + Math.random() * 0.24 : 0.96 + Math.random() * 0.08;
  if (Math.abs(pan) > 0.05) {
    const to = ctx.createStereoPanner();
    to.pan.value = pan;
    src.connect(gain).connect(to).connect(master);
  } else src.connect(gain).connect(master);
  src.start(0, start);
  if (length) {
    gain.gain.setValueAtTime(loud, now + length - 0.35);
    gain.gain.linearRampToValueAtTime(0, now + length);
    src.stop(now + length);
  }
  if (!turn) return;
  const mine = { src, gain };
  voice = mine;
  src.onended = () => {
    if (voice === mine) voice = null;
  };
}

/** Sets how loud a loop should be; 0 fades it out. Loops start the first time they are needed. */
export function loop(name: string, volume: number, pan = 0, rate = 1) {
  if (!ctx || !master) return;
  const running = loops.get(name);
  if (running) {
    running.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.1);
    running.src?.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.12);
    if (Math.abs(running.target - volume) > 0.001) {
      running.target = volume;
      running.gain.gain.setTargetAtTime(volume, ctx.currentTime, name === "music" || name === "hurry" ? 0.8 : 0.12);
    }
    return;
  }
  if (volume <= 0.004) return;
  const gain = ctx.createGain(), to = ctx.createStereoPanner(), mine: { gain: GainNode; pan: StereoPannerNode; src: AudioBufferSourceNode | null; target: number } = { gain, pan: to, src: null, target: 0 };
  gain.gain.value = 0;
  gain.connect(to).connect(master);
  loops.set(name, mine);
  void fetchBuffer(name).then((buffer) => {
    if (!buffer || !ctx) return;
    const src = ctx.createBufferSource(), level = ctx.createGain();
    src.buffer = seamless(buffer);
    src.loop = true;
    level.gain.value = measure(buffer).gain;
    src.connect(level).connect(gain);
    src.start();
    mine.src = src;
  });
}

export function silence() {
  for (const name of loops.keys()) loop(name, 0);
  voice?.src.stop();
  voice = null;
}

/** Two notes that do not get along: a car that had to stop for you. */
function horn() {
  if (!ctx || !master || ctx.state !== "running") return;
  const t = ctx.currentTime, gain = ctx.createGain(), soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 1400;
  for (const [at, long] of [[0, 0.13], [0.2, 0.26]]) {
    gain.gain.setValueAtTime(0, t + at);
    gain.gain.linearRampToValueAtTime(0.075, t + at + 0.015);
    gain.gain.setValueAtTime(0.075, t + at + long - 0.03);
    gain.gain.linearRampToValueAtTime(0, t + at + long);
  }
  for (const f of [392, 494]) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.connect(soft);
    o.start(t);
    o.stop(t + 0.5);
  }
  soft.connect(gain).connect(master);
}

/** The little voice that reads what the AI writes: one soft blip per few letters. */
export function blip(high: boolean) {
  if (!ctx || !master || ctx.state !== "running") return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime;
  osc.type = "triangle";
  osc.frequency.value = (high ? 330 : 190) * (0.9 + Math.random() * 0.25);
  gain.gain.setValueAtTime(0.09, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.07);
}
