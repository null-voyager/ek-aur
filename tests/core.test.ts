import test from "node:test"; import assert from "node:assert/strict";
import { fresh, complete, missedDay, saveStreak, refresh, dayDiff, addDays } from "../lib/state.ts";
import { phase, repCounter } from "../lib/reps.ts"; import type { Pt } from "../lib/reps.ts"; import { decide } from "../lib/verdict.ts";
test("streak grows daily, once per day, and resets after an unexcused gap", () => {
  let s = complete(fresh("2026-12-30"), "s1", 10, "2026-12-30");
  s = complete(s, "s2", 10, "2026-12-30"); assert.equal(s.streak, 1);
  s = complete(s, "s2", 10, "2026-12-31"); assert.equal(s.streak, 2);
  s = complete(s, "s3", 10, "2027-01-01"); assert.equal(s.streak, 3);
  assert.equal(missedDay(s, "2027-01-02"), false); assert.equal(missedDay(s, "2027-01-03"), true);
  assert.equal(complete(s, "s3", 10, "2027-01-03").streak, 1);
  const k = saveStreak(s, "2027-01-03"); assert.equal(missedDay(k, "2027-01-03"), false); assert.equal(k.streak, 3);
  assert.equal(complete(k, "s3", 10, "2027-01-03").streak, 4); assert.equal(s.done.length, 3);
});
test("dates and hearts", () => { assert.equal(dayDiff("2026-02-28", "2026-03-01"), 1); assert.equal(addDays("2027-01-01", -1), "2026-12-31");
  assert.equal(refresh({ ...fresh("2027-01-01"), hearts: 0 }, "2027-01-02").hearts, 5); });
const body = (knee: number): Pt[] => { const p = Array.from({ length: 33 }, () => ({ x: .5, y: .5, visibility: 1 }));
  const r = knee * Math.PI / 180; for (const [h, k, a] of [[23, 25, 27], [24, 26, 28]]) { p[k] = { x: .5, y: .7, visibility: 1 }; p[a] = { x: .5, y: .9, visibility: 1 }; p[h] = { x: .5 + .2 * Math.sin(r), y: .7 + .2 * Math.cos(r), visibility: 1 }; } return p; };
test("squats: full reps count, half reps, single noisy frames and hidden legs don't", () => {
  const run = (a: number[]) => { const c = repCounter(); return a.map(x => c(phase("squat", body(x)))).at(-1); };
  assert.equal(run([175, 175, 90, 90, 175, 175, 90, 90, 175, 175]), 2);
  assert.equal(run([175, 175, 130, 130, 175, 175]), 0); assert.equal(run([175, 175, 90, 175, 175]), 0);
  assert.equal(run([90, 90, 175, 175]), 0);
  assert.equal(phase("squat", body(90).map(p => ({ ...p, visibility: .1 }))), null);
});
test("health always wins; values measured live from Prism", () => {
  assert.equal(decide(.97, 2.35), "rest"); assert.equal(decide(.87, .1), "rest"); assert.equal(decide(.1, 2.71), "freeze");
  assert.equal(decide(.03, .67), "sentence"); assert.equal(decide(.03, .4), "sentence"); });
