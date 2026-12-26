import test from "node:test"; import assert from "node:assert/strict";
import { Stroll, ringPath, ringsOf, setsText, treeOf, treesOf, goldOf } from "../lib/grove.ts";
import { addDays } from "../lib/dates.ts";
import { MOVES } from "../lib/moves.ts";
import type { Log } from "../lib/plan.ts";

const day = (day: string, place: "gym" | "home", ...stops: Log["stops"]): Log => ({ day, place, minutes: 45, stops });
const s = (move: string, did: number[], more: object = {}) => ({ move, target: 10, did, ...more });
const small = day("2026-12-01", "home", s("squat", [10]), s("plank", [20])), big = day("2026-12-02", "gym", ...["leg_press", "leg_curl", "lat_pulldown", "bench_press", "biceps_curl"].map(m => s(m, [10, 10, 10])));

test("pines come from the gym and round trees from home", () => { assert.equal(treeOf(big, 0).kind, "pine"); assert.equal(treeOf(small, 0).kind, "round"); });
test("more work grows a taller tree", () => {
  const t = (n: number) => treeOf(day("2026-12-05", "gym", ...Array.from({ length: n }, () => s("leg_press", [10, 10, 10]))), 0).tall; assert.ok(t(1) < t(3) && t(3) < t(6)); assert.ok(t(1) >= 0 && t(40) <= 1);
});
test("a warm-up doesn't make a tree taller", () => assert.equal(treeOf(day("2026-12-05", "gym", s("march", [30]), s("leg_press", [10])), 0).tall, treeOf(day("2026-12-05", "gym", s("leg_press", [10])), 0).tall));
test("the newest tree comes first, and no tree ever changes when a new one grows", () => {
  const log = Array.from({ length: 30 }, (_, i) => day(`2026-11-${String(i + 1).padStart(2, "0")}`, i % 3 ? "gym" : "home", s("squat", [10, 10]))), before = treesOf(log), after = treesOf([...log, big]);
  assert.equal(after.length, 31); assert.deepEqual(after.slice(1), before); assert.deepEqual(after[0], treeOf(big, 30));
});
test("trees stand on both sides and don't all look the same", () => {
  const t = treesOf(Array.from({ length: 28 }, (_, i) => day(`2026-02-${String(i + 1).padStart(2, "0")}`, "gym", s("squat", [10])))); assert.equal(t.filter(x => x.side > 0).length, 14); assert.ok(new Set(t.map(x => x.look)).size > 2); assert.ok(new Set(t.map(x => x.off.toFixed(1))).size > 5); assert.ok(t.every(x => x.off >= 0 && x.off <= 1));
});
test("trees too far away to see one by one are spread over both hills at the horizon", () => {
  const all = treesOf(Array.from({ length: 200 }, (_, i) => day(addDays("2026-01-01", i), "gym", s("leg_press", [10])))), hills = [0, 1].map(h => all.filter(t => Math.floor(t.far) === h).map(t => t.far % 1));
  for (const h of hills) { assert.ok(h.length > 70, `${h.length} on one hill`); for (let part = 0; part < 5; part++) assert.ok(h.filter(x => x >= part / 5 && x < (part + 1) / 5).length > 6, `part ${part} of a hill is nearly empty`); }
});
test("whoever trains in turns at the gym and at home still gets both kinds of trees on both sides", () => {
  for (const every of [2, 3, 4]) { const t = treesOf(Array.from({ length: 56 }, (_, i) => day(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), i % every ? "gym" : "home", s("squat", [10])))); for (const kind of ["pine", "round"]) for (const side of [1, -1]) assert.ok(t.filter(x => x.kind === kind && x.side === side).length >= 3, `${every} ${kind} ${side}`); for (let i = 2; i < t.length; i++) assert.ok(!(t[i].side === t[i - 1].side && t[i].side === t[i - 2].side), "never three in a row on one side"); }
});
test("one ring for every set, and the gold one is the last set of the one more", () => {
  const l = day("2026-12-03", "gym", s("march", [30]), s("lat_pulldown", [11, 11, 11], { oneMore: true }), s("plank", [30, 30])); assert.deepEqual(ringsOf(l), [false, false, false, true, false, false]);
});
test("sets are written short: 3 x 12, or every number when they differ", () => { assert.equal(setsText([12, 12, 12]), "3 × 12"); assert.equal(setsText([12]), "12"); assert.equal(setsText([12, 11, 9]), "12, 11, 9"); assert.equal(setsText([]), ""); });

test("pulling walks into the forest, whichever way you pull first", () => {
  for (const way of [1, -1]) { const w = new Stroll(20, 0.03); for (let i = 0; i < 10; i++) w.pull(way * 12, 16); assert.ok(w.at > 3 && w.at < 4, `${w.at}`); for (let i = 0; i < 4; i++) w.pull(way * -12, 16); assert.ok(w.at > 2 && w.at < 2.4, "and pulling back brings you back"); }
});
test("the way stays the same until you are back at the newest tree", () => {
  const w = new Stroll(20, 0.03), rest = () => { w.letGo(); for (let i = 0; i < 400 && w.step(16); i++); }; for (let i = 0; i < 10; i++) w.pull(-12, 16); rest(); const far = w.at; w.pull(12, 16); assert.ok(w.at < far); w.to(0); rest(); w.pull(12, 16); w.pull(12, 16); assert.ok(w.at > 0);
});
test("you always stop right in front of a tree, and never leave the forest", () => {
  for (const n of [1, 2, 9, 1000]) for (const dy of [3, 40, 400, -400]) { const w = new Stroll(n, 0.03); for (let i = 0; i < 60; i++) { w.pull(dy, 16); assert.ok(w.at > -0.5 && w.at < n - 0.5); } w.letGo(); let i = 0; while (w.step(16)) assert.ok(++i < 2000, "it comes to rest"); assert.ok(Number.isInteger(w.at) && w.at >= 0 && w.at < n, `${n} ${w.at}`); }
});
test("a quick pull carries you further than a slow one", () => {
  const go = (ms: number) => { const w = new Stroll(100, 0.03); for (let i = 0; i < 6; i++) w.pull(20, ms); w.letGo(); while (w.step(16)); return w.at; }; assert.ok(go(8) > go(80) + 2);
});
test("a step takes you exactly one tree further, also when you tap quickly", () => {
  const w = new Stroll(10, 0.03); w.by(1); w.step(16); w.by(1); w.step(16); w.by(1); while (w.step(16)); assert.equal(w.at, 3); w.by(-9); while (w.step(16)); assert.equal(w.at, 0); w.by(99); while (w.step(16)); assert.equal(w.at, 9);
});
test("a ring is a closed line around the middle, and no two are the same", () => {
  const nums = (p: string) => p.match(/-?\d+(\.\d+)?/g)!.map(Number); for (const r of [4, 20, 60]) { const n = nums(ringPath(2, r)); for (let i = 0; i < n.length; i += 2) assert.ok(Math.abs(Math.hypot(n[i], n[i + 1]) - r) < r * 0.09); } assert.match(ringPath(1, 9), /^M.*Z$/); assert.notEqual(ringPath(1, 9), ringPath(2, 9));
});

test("the finish says how today's one more compares with last time", () => {
  const w = (day: string, stops: Log["stops"]): Log => ({ day, place: "gym", minutes: 45, stops }), x = (move: string, target: number, did: number[], kg?: number) => ({ move, target, did, oneMore: true, ...(kg === undefined ? {} : { kg }) });
  assert.deepEqual(goldOf([w("2026-12-01", [x("squat", 9, [9, 9, 9])])]), { move: "squat", key: "one_more" }); // the first time there is nothing to compare with
  assert.deepEqual(goldOf([w("2026-12-01", [x("squat", 8, [8])]), w("2026-12-03", [x("squat", 9, [9])])]), { move: "squat", key: "one_more_than" });
  assert.deepEqual(goldOf([w("2026-12-01", [x("leg_press", 12, [12], 20)]), w("2026-12-03", [x("leg_press", 8, [8], 25)])]), { move: "leg_press", key: "step_up" });
  assert.equal(goldOf([w("2026-12-01", [x("squat", 9, [8, 8])])]), null); // it wasn't reached, so nothing is claimed
  assert.equal(goldOf([w("2026-12-01", [{ move: "squat", target: 9, did: [9] }])]), null); assert.equal(goldOf([]), null);
  const easy = MOVES.find(m => m.harder)!; assert.deepEqual(goldOf([w("2026-12-01", [x(easy.id, 12, [12])]), w("2026-12-03", [x(easy.harder!, 8, [8])])]), { move: easy.harder, key: "step_up" });
});
