import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { POST as dinner } from "@/app/api/dinner/route";
import { POST as judge } from "@/app/api/judge/route";
import { POST as plan } from "@/app/api/plan/route";
import type { Plan } from "@/game/content";
import { judgeDinner, judgeLocally, type Facts, type Review, type Verdict } from "@/game/judge";
import { planLocally } from "@/game/plan";

const facts: Facts = {
  project: "my database project", done: 2, steps: 8, larps: ["Colour-code the plan"], hits: 1, finished: false, nextStep: "Fix the query", chores: [], away: 0,
};
let player = 0;
const send = (data: unknown, who = `player-${player++}`) =>
  new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": who }, body: typeof data === "string" ? data : JSON.stringify(data) });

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

test("house rules: vague is larp, honest is legit", () => {
  const larp = ["I was very productive today, basically almost ready", "tired", "I finished everything", "Research, inspiration, vibes"];
  const legit = ["I avoided it and coloured the plan. Next I open the file.", "I only did 2 steps, I was scrolling", "I didn't start because I was scared"];
  for (const s of larp) assert.equal(judgeLocally(s, facts, []).legit, false, s);
  for (const s of legit) assert.equal(judgeLocally(s, facts, []).legit, true, s);
});

test("the same excuse never works twice", () => {
  const said = "I avoided it and coloured the plan";
  assert.equal(judgeLocally(said, facts, []).legit, true);
  assert.equal(judgeLocally(said, facts, ["I avoided it and coloured the plan again"]).legit, false);
});

test("every kind of task becomes eight small steps", () => {
  for (const task of ["my database project", "study for the physics exam", "that job application", "call the dentist", "clean my room", "", "asdf"]) {
    assert.equal(planLocally(task).steps.length, 8, task);
  }
});

test("dinner: using all three things beats nonsense", () => {
  const items = ["egg", "banana", "cheese"];
  assert.ok(judgeDinner(items, "Crispy banana omelette with egg and melted cheese").stars > judgeDinner(items, "idk").stars);
});

test("without an API key the game still answers everything", async () => {
  const p = (await (await plan(send({ task: "learn SQL", needs: ["dishes"] }))).json()) as Plan;
  assert.equal(p.source, "rules");
  assert.equal(p.steps.length, 8);
  assert.equal(((await (await judge(send({ text: "I avoided it, honestly", facts }))).json()) as Verdict).source, "rules");
  assert.equal(((await (await dinner(send({ items: ["egg"], dish: "egg" }))).json()) as Review).source, "rules");
});

test("a good AI plan is used, cleaned and cut to size", async () => {
  const steps = Array.from({ length: 11 }, (_, i) => `Step <b>${i}</b> ${"long ".repeat(30)}`);
  const sent = fakeModel("```json\n" + JSON.stringify({ project: "the <i>thesis</i>", steps, pings: ["one new citation"], clues: { dishes: "No plates.", mow: "Not asked for." } }) + "\n```");
  const p = (await (await plan(send({ task: "my thesis", needs: ["dishes"] }))).json()) as Plan;
  assert.equal(p.source, "ai");
  assert.equal(p.steps.length, 8);
  assert.ok(p.steps.every((s) => s.length <= 60 && !/[<>]/.test(s)));
  assert.deepEqual(p.clues, { dishes: "No plates." });
  assert.equal(sent[0].key, "test-key");
  assert.ok(!sent[0].url.includes("test-key"), "the key never goes in the address");
});

test("broken, empty or failing AI answers fall back to house rules", async () => {
  for (const [answer, status] of [["not json", 200], ["{}", 200], ['{"legit":"yes","reply":"x"}', 200], ["{}", 429], ["{}", 500]] as const) {
    fakeModel(answer, status);
    const v = (await (await judge(send({ text: "I did two steps and stopped", facts }))).json()) as Verdict;
    assert.equal(v.source, "rules", `${status} ${answer}`);
  }
});

test("a repeated excuse is caught without spending an AI request", async () => {
  const sent = fakeModel('{"legit":true,"reply":"Fine."}');
  const said = "I watched one episode because I was scared";
  const v = (await (await judge(send({ text: said, facts, past: [said] }))).json()) as Verdict;
  assert.equal(v.legit, false);
  assert.equal(sent.length, 0);
});

test("one player cannot burn the free quota", async () => {
  const sent = fakeModel('{"legit":true,"reply":"Okay, that is the truth."}');
  for (let i = 0; i < 30; i++) await judge(send({ text: `Attempt number ${i} was honest work`, facts }, "greedy"));
  assert.ok(sent.length <= 12, `${sent.length} requests went out`);
});

test("rubbish input does not crash the server", async () => {
  for (const data of ["", "null", "[]", "{", '{"text":5,"facts":null}', "x".repeat(20000)]) {
    for (const route of [plan, judge, dinner]) assert.equal((await route(send(data))).status, 200);
  }
});
