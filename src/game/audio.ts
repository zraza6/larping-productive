/** Small sound engine: one-shots, loops and two music tracks that cross-fade. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const loops = new Map<string, { gain: GainNode; target: number }>();
let voice: AudioBufferSourceNode | null = null;
let muted = false;

const VOLUME: Record<string, number> = {
  click: 0.35, ping: 0.35, alarm: 0.4, hit: 0.6, bad: 0.45, good: 0.5, notnow: 0.55, scrub: 0.4, truck: 0.5, bark: 0.5, meow: 0.5, stamp: 0.9, "say-legit": 1, "say-larp": 1, fanfare: 0.55,
};
const VOICES = new Set([
  "intro", "call-f", "call-m", "final-f", "final-m", "legit-f", "legit-m", "larp-f", "larp-m", "win-f", "win-m", "repeat-f",
  "repeat-m", "fridge", "mower-voice", "tv", "mirror", "project", "mom", "boss-laugh", "boss-angry", "boss-scared", "lure-nap", "lure-plan",
  "lure-dishes", "lure-playlist", "lure-hello",
]);

/** The announcer takes a breath first. Skip it, so the word lands with the stamp. */
const SKIP: Record<string, number> = { "say-legit": 0.66, "say-larp": 0.26 };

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
    for (const n of ["click", "ping", "alarm", "hit", "notnow", "good", "bad", "stamp", "say-legit", "say-larp", "boss-laugh"]) void fetchBuffer(n);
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

export async function play(name: string) {
  if (!ctx || !master) return;
  const buffer = await fetchBuffer(name);
  if (!buffer || !ctx || !master) return;
  const isVoice = VOICES.has(name);
  if (isVoice) {
    try {
      voice?.stop();
    } catch {}
  }
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  src.buffer = buffer;
  gain.gain.value = isVoice ? 1 : (VOLUME[name] ?? 0.5);
  if (!isVoice && !SKIP[name]) src.playbackRate.value = 0.95 + Math.random() * 0.1;
  src.connect(gain).connect(master);
  src.start(0, SKIP[name] ?? 0);
  if (isVoice) voice = src;
}

/** Sets how loud a loop should be; 0 fades it out. Loops start the first time they are needed. */
export function loop(name: string, volume: number) {
  if (!ctx || !master) return;
  const running = loops.get(name);
  if (running) {
    if (Math.abs(running.target - volume) > 0.001) {
      running.target = volume;
      running.gain.gain.setTargetAtTime(volume, ctx.currentTime, name === "music" || name === "hurry" ? 0.8 : 0.12);
    }
    return;
  }
  if (volume <= 0) return;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(master);
  loops.set(name, { gain, target: 0 });
  void fetchBuffer(name).then((buffer) => {
    if (!buffer || !ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(gain);
    src.start();
  });
}

export function silence() {
  for (const name of loops.keys()) loop(name, 0);
  try {
    voice?.stop();
  } catch {}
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
