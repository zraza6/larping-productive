/** Talks to Google's free models. The key stays on the server; every caller has a local fallback. */
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const FAST = "gemini-3.5-flash-lite";
export const JUDGE = "gemma-4-31b-it";

type Reply = { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };

/** Models that refused our optional settings once, so we stop sending them. */
const plain = new Set<string>();

function parse(text: string): unknown {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function call(model: string, system: string, user: string, key: string, signal: AbortSignal): Promise<unknown> {
  const send = (simple: boolean) =>
    fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      signal,
      cache: "no-store",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 1200,
          ...(simple ? {} : { thinkingConfig: { thinkingLevel: "minimal" } }),
          ...(simple || model.startsWith("gemma") ? {} : { responseMimeType: "application/json" }),
        },
      }),
    });
  let res = await send(plain.has(model));
  if (res.status === 400 && !plain.has(model)) {
    plain.add(model);
    res = await send(true);
  }
  if (!res.ok) throw new Error(`${model}: ${res.status}`);
  const data = (await res.json()) as Reply;
  const text = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  return parse(text);
}

/** Tries each model in turn and returns the first valid answer, or null when none is available. */
export async function ask<T>(models: string[], system: string, user: string, check: (raw: unknown) => T | null): Promise<T | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const signal = AbortSignal.timeout(8500);
  for (const model of models) {
    try {
      const good = check(await call(model, system, user, key, signal));
      if (good) return good;
    } catch (e) {
      // Only the model name and status are logged, never the player's words.
      console.warn("AI unavailable:", e instanceof Error ? e.message : "unknown error");
      if (signal.aborted) break;
    }
  }
  return null;
}

const hits = new Map<string, number[]>();
/** At most `max` AI requests a minute per player; past that, the local rules answer. */
export function allowed(req: Request, max: number): boolean {
  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local", now = Date.now();
  const recent = (hits.get(who) ?? []).filter((t) => now - t < 60_000);
  if (hits.size > 5000) hits.clear();
  if (recent.length >= max) return false;
  hits.set(who, [...recent, now]);
  return true;
}

export const clean = (v: unknown, max: number): string =>
  typeof v === "string" ? v.replace(/[\p{C}<>]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const raw = await req.text();
    if (raw.length > 8000) return {};
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}