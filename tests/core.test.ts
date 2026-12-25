import test from "node:test"; import assert from "node:assert/strict";
import { fresh, complete, missedDay, saveStreak, refresh, dayDiff, addDays } from "../lib/state.ts";
import { phase, repCounter } from "../lib/reps.ts"; import type { MoveId, Pt } from "../lib/reps.ts"; import { decide } from "../lib/verdict.ts";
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
const oneLeg = (knee: number) => { const p = body(175); for (const i of [23, 25, 27]) p[i] = body(knee)[i]; return p; };
const arm = (elbow: number): Pt[] => { const p = body(175), q = body(elbow); p[11] = p[12] = q[23]; p[13] = p[14] = q[25]; p[15] = p[16] = q[27]; return p; };
const run = (move: MoveId, frames: Pt[][]) => { const c = repCounter(); return frames.map(f => c(phase(move, f))).at(-1); };
const squats = (a: number[]) => run("squat", a.map(body));
test("counts full-depth squats", () => assert.equal(squats([175, 175, 90, 90, 175, 175, 90, 90, 175, 175]), 2));
// Knee angles measured from a real clip: a phone propped upright, person facing it. The camera flattens the bend.
test("counts squats filmed from the front", () => assert.equal(squats([173, 167, 157, 145, 139, 141, 145, 169, 173, 174, 170, 152, 141, 137, 144, 167, 174, 170, 147, 141, 139, 141, 151, 166, 172, 174, 156, 146, 140, 154, 167, 170]), 4));
test("counts a squat when one knee looks straighter than the other", () => assert.equal(run("squat",
  [[175, 175], [175, 175], [141, 153], [140, 154], [175, 175], [175, 175]].map(([l, r]) => { const p = body(l); for (const i of [24, 26, 28]) p[i] = body(r)[i]; return p; })), 1));
test("ignores small knee wobbles", () => assert.equal(squats([175, 175, 158, 156, 158, 175, 175]), 0));
test("ignores one noisy frame", () => assert.equal(squats([175, 175, 90, 175, 175]), 0));
test("ignores standing up at the start", () => assert.equal(squats([90, 90, 175, 175]), 0));
test("ignores hidden legs", () => assert.equal(phase("squat", body(90).map(p => ({ ...p, visibility: .1 }))), null));
test("a step on one leg is not a squat", () => assert.equal(run("squat", [175, 175, 100, 100, 100, 175, 175].map(oneLeg)), 0));
test("counts a lunge, where one knee bends more", () => assert.equal(run("lunge", [175, 175, 90, 90, 175, 175].map(oneLeg)), 1));
test("counts beginner push-ups that stop short of the wall", () => assert.equal(run("wallpush", [174, 174, 140, 121, 120, 134, 171, 171].map(arm)), 1));
test("health always wins; values measured live from Prism", () => {
  assert.equal(decide(.97, 2.35), "rest"); assert.equal(decide(.87, .1), "rest"); assert.equal(decide(.1, 2.71), "freeze");
  assert.equal(decide(.03, .67), "sentence"); assert.equal(decide(.03, .4), "sentence"); });
