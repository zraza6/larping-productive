/** Small, failure-proof wrapper: the game must work with storage blocked. */
type Save = { excuses: string[]; best: Record<string, number> };

const KEY = "larping-productive";
const EMPTY: Save = { excuses: [], best: {} };
let cache: Save | null = null;
const listeners = new Set<() => void>();

export function load(): Save {
  if (cache) return cache;
  let save = EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && Array.isArray(raw.excuses) && raw.best && typeof raw.best === "object") save = raw;
  } catch {}
  cache = save;
  return save;
}

function store(save: Save) {
  cache = save;
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const serverSave = () => EMPTY;

export function rememberExcuse(text: string) {
  const save = load();
  store({ ...save, excuses: [...save.excuses, text.slice(0, 280)].slice(-12) });
}

/** Saves the score and returns true when it is a new best. */
export function recordScore(key: string, value: number): boolean {
  const save = load();
  if (value <= (save.best[key] ?? 0)) return false;
  store({ ...save, best: { ...save.best, [key]: value } });
  return true;
}
