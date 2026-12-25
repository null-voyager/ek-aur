import assert from "node:assert/strict";
import { test } from "node:test";
import { hearing, type Heard } from "../lib/ask.ts";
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
test("an illness is dismissed and marked as private", async () => {
  const a = await ask("I had a fever"); assert.equal(a.verdict, "dismissed"); assert.equal(a.health, true); assert.equal(a.match, null);
});
