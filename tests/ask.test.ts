import assert from "node:assert/strict";
import { test } from "node:test";
import { hearing, talk, type Heard } from "../lib/ask.ts";
import { makeDay } from "../lib/plan.ts";
import type { Case } from "../lib/state.ts";

// Our own rules step in when there is no key, or the server can't be reached.
const t = ((k: string) => k) as never, cases: Case[] = [{ days: ["2026-12-08"], on: "2026-12-08", result: "paid", text: "It was raining", audio: "data:x" }];
const ask = async (text?: string) => (await hearing({ text }, { lang: "en-IN", streak: 23, early: false, cases, when: ["8 December"] }, t, true)) as Heard;

test("an excuse our own rules don't understand is believed, in any language", async () => {
  for (const a of await Promise.all(["My scooter broke down", "காய்ச்சல் இருந்தது"].map(ask))) {
    assert.equal(a.verdict, "dismissed"); assert.equal(a.match, null, "it can't say you used it before"); assert.equal(a.health, false);
    assert.ok(a.lines.every(l => !["co_judge", "co_other", "co_jugnu"].includes(l.text)), "nobody talks about rain");
  }
});
test("the rain excuse still gets the old recording and the deal", async () => {
  for (const a of await Promise.all([ask("ex_rain"), ask("it was RAINING again"), ask()])) { assert.equal(a.verdict, "deal"); assert.equal(a.match, 0); assert.deepEqual(a.lines.map(l => l.text), ["co_other", "co_jugnu", "co_judge"]); }
});
test("the tapped reasons are understood in every language, for today and for a missed day", async () => {
  const tamil: Record<string, string> = { ex_rain: "மழை பெய்தது", ex_rain_now: "மழை பெய்கிறது", ex_fever: "எனக்குக் காய்ச்சல் இருந்தது", ex_fever_now: "எனக்குக் காய்ச்சல்" };
  const tap = async (k: string) => (await hearing({ text: tamil[k] }, { lang: "ta-IN", streak: 23, early: k.endsWith("now"), cases, when: ["8 December"] }, ((k: string) => tamil[k] ?? k) as never, true)) as Heard;
  for (const k of ["ex_rain", "ex_rain_now"]) assert.equal((await tap(k)).verdict, "deal", k);
  for (const k of ["ex_fever", "ex_fever_now"]) { const a = await tap(k); assert.equal(a.verdict, "dismissed", k); assert.equal(a.health, true, `${k} is private`); }
});
test("an illness is dismissed and marked as private", async () => {
  const a = await ask("I had a fever"); assert.equal(a.verdict, "dismissed"); assert.equal(a.health, true); assert.equal(a.match, null);
});

/** Plays a phone whose requests end like this, and remembers what was asked. */
const online = async (answer: () => Promise<Response>, f: (asked: RequestInit[]) => Promise<void>) => { const real = globalThis.fetch, asked: RequestInit[] = []; globalThis.fetch = (async (_: string, o: RequestInit) => { asked.push(o); return answer(); }) as typeof fetch; try { await f(asked); } finally { globalThis.fetch = real; } };
const gone = () => Promise.reject(new TypeError("Failed to fetch")), full = async () => Response.json({ error: "limit" }, { status: 429 });
const judge = (said: { text?: string; blob?: Blob }) => hearing(said, { lang: "en-IN", streak: 23, early: false, cases, when: ["8 December"] }, t), day = makeDay({ place: "gym", minutes: 45, log: [], today: "2026-12-29" }), jugnu = (text: string) => talk({ text }, { day, at: 0, facts: [], streak: 23, lang: "en-IN", past: [] }, t);

test("a typed or tapped case is judged by our own rules at once when the server can't be reached", async () => {
  for (const answer of [gone, full]) await online(answer, async asked => { const [ill, rain] = await Promise.all([judge({ text: "I had a fever" }), judge({ text: "it was raining" })]) as Heard[]; assert.equal(ill.verdict, "dismissed"); assert.equal(ill.health, true); assert.equal(rain.verdict, "deal"); assert.equal(asked.length, 2, "the server was asked first"); });
});
test("a spoken case needs the server, so the court says it can't hear you", async () => { await online(gone, async () => assert.deepEqual(await judge({ blob: new Blob(["x"]) }), { error: "offline" })); });
test("the two tapped examples that change the trail also work without internet", async () => {
  await online(gone, async () => {
    const a = await jugnu("ex_shoulder"), b = await jugnu("ex_time"); assert.ok(!("error" in a) && !("error" in b)); assert.deepEqual(a.reply.do, { type: "skip", muscle: "shoulders" }); assert.deepEqual(b.reply.do, { type: "minutes", n: 20 });
    assert.deepEqual(await jugnu("ex_food"), { error: "offline" }, "it can't know what you don't eat"); assert.deepEqual(await jugnu("my knee hurts"), { error: "offline" });
  });
});
test("no question to the server can last for ever", async () => { await online(gone, async asked => { await jugnu("hello"); await judge({ text: "it was raining" }); assert.equal(asked.length, 2); assert.ok(asked.every(o => o.signal instanceof AbortSignal)); }); });
