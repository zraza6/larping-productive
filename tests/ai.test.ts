/** The AI routes: what they send, what they accept, and what happens when the AI is not there. */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST as answers } from "@/app/api/answers/route";
import { POST as dinner } from "@/app/api/dinner/route";
import { POST as judge } from "@/app/api/judge/route";
import { POST as morning } from "@/app/api/morning/route";
import { POST as plan } from "@/app/api/plan/route";
import { TASKS, type Plan } from "@/game/content";
import { answersLocally, dinnerLocally, judgeLocally, morningLocally, planLocally, type Answers, type Dinner, type Facts, type Verdict } from "@/game/house-rules";

const facts: Facts = {
  task: "project", won: false, damage: 3, steps: ["Open the file", "Fix one small thing"], chores: [], larps: ["colour-coding the plan"], hits: 1, away: 0, thrown: 0,
  next: "Write the query",
};
let player = 0;
const send = (data: unknown, who = `player-${player++}`) =>
  new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": who }, body: typeof data === "string" ? data : JSON.stringify(data) });
const read = async <T>(res: Promise<Response>) => (await (await res).json()) as T;

const realFetch = globalThis.fetch;
/** Pretends to be Google's API and remembers what we sent. */
function fakeModel(answer: string, status = 200) {
  const sent: { url: string; body: string; key: string | null }[] = [];
  process.env.GEMINI_API_KEY = "test-key";
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent.push({ url: String(url), body: String(init.body), key: new Headers(init.headers).get("x-goog-api-key") });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "secret thinking", thought: true }, { text: answer }] } }] }), { status });
  }) as typeof fetch;
  return sent;
}
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
});

test("every monster has a full plan without any AI", () => {
  for (const t of TASKS) assert.equal(new Set(planLocally(t.id).steps).size, 8, t.id);
});

test("house rules always offer one honest answer and two larps, and the honest one moves around", () => {
  const places = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const { options } = answersLocally({ ...facts, hits: i });
    assert.equal(options.length, 3);
    assert.equal(options.filter((o) => o.legit).length, 1);
    assert.equal(new Set(options.map((o) => o.text)).size, 3);
    places.add(options.findIndex((o) => o.legit));
  }
  assert.equal(places.size, 3);
});

test("the first call of the evening has an answer that fits: real steps, then thrown out", () => {
  const honest = answersLocally({ ...facts, larps: [], hits: 0, thrown: 1, steps: ["a", "b", "c"] }).options.find((o) => o.legit)!;
  assert.equal(honest.text, "3 real steps. Then he threw me out.");
});

test("spoken answers: vague is larp, honest is legit", () => {
  const larp = ["I was very productive today, basically almost ready", "tired", "I finished everything", "Research, inspiration, vibes"];
  const legit = ["I avoided it and coloured the plan. Next I open the file.", "I only did 2 steps, I was scrolling", "I didn't start because I was scared"];
  for (const s of larp) assert.equal(judgeLocally(s, facts).legit, false, s);
  for (const s of legit) assert.equal(judgeLocally(s, facts).legit, true, s);
});

test("without an API key the game still answers everything", async () => {
  const p = await read<Plan>(plan(send({ task: "exam" })));
  assert.deepEqual([p.source, p.steps.length, p.name], ["rules", 8, "The Exam"]);
  assert.equal((await read<Answers>(answers(send({ facts })))).options.length, 3);
  assert.equal((await read<Verdict>(judge(send({ text: "I avoided it, honestly", facts })))).source, "rules");
  assert.equal((await read<Verdict>(morning(send({ facts })))).reply, morningLocally(facts).reply);
  assert.equal((await read<Dinner>(dinner(send({ items: ["egg", "cheese"] })))).dish, dinnerLocally(["egg", "cheese"]).dish);
});

test("a good AI plan is used, cleaned and cut to size", async () => {
  const steps = Array.from({ length: 11 }, (_, i) => `Step <b>${i}</b> ${"long ".repeat(30)}`);
  const sent = fakeModel("```json\n" + JSON.stringify({ steps, pings: ["one new citation"] }) + "\n```");
  const p = await read<Plan>(plan(send({ task: "exam" })));
  assert.equal(p.source, "ai");
  assert.equal(p.steps.length, 8);
  assert.ok(p.steps.every((s) => s.length <= 48 && !/[<>]/.test(s)));
  assert.equal(sent[0].key, "test-key");
  assert.ok(!sent[0].url.includes("test-key"), "the key never goes in the address");
});

test("AI answers only count with exactly one honest way out", async () => {
  const option = (legit: boolean, n: number) => ({ text: `Answer ${n}`, legit, reply: `Reply ${n}` });
  fakeModel(JSON.stringify({ options: [option(false, 1), option(true, 2), option(false, 3)] }));
  assert.equal((await read<Answers>(answers(send({ facts })))).source, "ai");
  for (const bad of [[option(true, 1), option(true, 2), option(false, 3)], [option(false, 1), option(false, 2), option(false, 3)], [option(true, 1)]]) {
    fakeModel(JSON.stringify({ options: bad }));
    assert.equal((await read<Answers>(answers(send({ facts })))).source, "rules");
  }
});

test("the AI hears what really happened", async () => {
  const sent = fakeModel('{"reply":"So, the colours."}');
  await morning(send({ facts }));
  assert.match(sent[0].body, /colour-coding the plan/);
  assert.match(sent[0].body, /Finished it tonight: no/);
});

test("broken, empty or failing AI answers fall back to house rules", async () => {
  for (const [answer, status] of [["not json", 200], ["{}", 200], ['{"legit":"yes","reply":"x"}', 200], ["{}", 429], ["{}", 500]] as const) {
    fakeModel(answer, status);
    assert.equal((await read<Verdict>(judge(send({ text: "I did two steps and stopped", facts })))).source, "rules", `${status} ${answer}`);
  }
});

test("one player cannot burn the free quota", async () => {
  const sent = fakeModel('{"legit":true,"reply":"Okay, that is the truth."}');
  for (let i = 0; i < 30; i++) await judge(send({ text: `Attempt number ${i} was honest work`, facts }, "greedy"));
  assert.ok(sent.length <= 12, `${sent.length} requests went out`);
});

test("rubbish input does not crash the server", async () => {
  for (const data of ["", "null", "[]", "{", '{"text":5,"facts":null,"items":[1,{}],"task":{}}', "x".repeat(20000)]) {
    for (const route of [plan, answers, judge, morning, dinner]) assert.equal((await route(send(data))).status, 200);
  }
});
