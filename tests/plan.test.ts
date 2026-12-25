import test from "node:test"; import assert from "node:assert/strict";
import { MOVES, getMove, MUSCLES, type Muscle } from "../lib/moves.ts";
import { makeDay, swapStop, rebuild, freshness, target, minutesFor, lengthOf, type Log, currentStop, moveOn, type Day } from "../lib/plan.ts";
import { FOODS, canEat, foodsFor } from "../lib/foods.ts";
import { addDays } from "../lib/dates.ts";

const T = "2026-12-25";
const did = (day: string, place: "gym" | "home", ...stops: [string, number, number?][]): Log =>
  ({ day, place, minutes: 45, stops: stops.map(([move, reps, kg]) => ({ move, target: reps, did: [reps, reps, reps], kg })) });
const main = (d: ReturnType<typeof makeDay>) => d.stops.filter(s => !s.warm);

test("every move has what the screens need", () => {
  for (const m of MOVES) { assert.ok(m.name && m.cue && m.to >= m.from && m.sets > 0, m.id); assert.ok(MUSCLES.includes(m.muscle), m.id); }
  assert.equal(new Set(MOVES.map(m => m.id)).size, MOVES.length);
});
test("the home track needs no equipment", () => { for (const m of MOVES) if (m.place !== "gym") assert.equal(m.kg, undefined, m.id); });
test("a trail only uses moves its place has", () => {
  for (const place of ["gym", "home"] as const) for (const s of makeDay({ place, minutes: 45, log: [], today: T }).stops) assert.ok([place, "both"].includes(getMove(s.move)!.place), s.move);
});
test("a trail fits the time you have", () => {
  for (const place of ["gym", "home"] as const) for (const minutes of [5, 10, 15, 20, 30, 45, 60]) {
    const d = makeDay({ place, minutes, log: [], today: T }); assert.ok(minutesFor(d.stops) <= minutes * 1.1, `${place} ${minutes}: ${minutesFor(d.stops)}`); assert.ok(main(d).length >= 1);
  }
  assert.ok(main(makeDay({ place: "gym", minutes: 45, log: [], today: T })).length >= 4);
});
test("a trail starts with a warm-up", () => assert.equal(makeDay({ place: "gym", minutes: 45, log: [], today: T }).stops[0].warm, true));
test("sore muscles are left out", () => {
  const d = makeDay({ place: "gym", minutes: 45, avoid: ["legs", "back"], log: [], today: T });
  for (const s of d.stops) { const m = getMove(s.move)!; assert.ok(!["legs", "back"].includes(m.muscle), s.move); assert.ok(!(m.also ?? []).includes("legs"), s.move); }
});
test("when everything is sore there is still a short, gentle trail", () => {
  const d = makeDay({ place: "home", minutes: 45, avoid: [...MUSCLES], log: [], today: T });
  assert.ok(d.stops.length >= 1); assert.ok(d.stops.every(s => s.warm)); assert.equal(d.gentle, true);
});
test("no move appears twice on one trail", () => { for (const place of ["gym", "home"] as const) { const ids = makeDay({ place, minutes: 60, log: [], today: T }).stops.map(s => s.move); assert.equal(new Set(ids).size, ids.length); } });

test("there is exactly one 'one more', even for someone new", () => {
  for (const place of ["gym", "home"] as const) for (const log of [[], [did("2026-12-22", place, place === "gym" ? ["lat_pulldown", 10, 35] : ["knee_pushup", 8])]])
    assert.equal(makeDay({ place, minutes: 45, log, today: T }).stops.filter(s => s.oneMore).length, 1);
});
test("one more means one more rep than last time, at the same weight", () => {
  assert.deepEqual(target(getMove("lat_pulldown")!, [did("2026-12-22", "gym", ["lat_pulldown", 10, 35])], true), { move: "lat_pulldown", kg: 35, target: 11, last: 10 });
});
test("'one more' goes to an exercise that can still grow", () => {
  // split squats and back lifts are at the top of their range, with no heavier weight and no harder version
  const log = [did("2026-12-20", "home", ["split_squat", 12], ["back_lift", 12], ["wall_pushup", 9])], d = makeDay({ place: "home", minutes: 15, log, today: T }), gold = d.stops.find(s => s.oneMore)!;
  assert.ok(d.stops.some(s => s.move === "split_squat") && d.stops.some(s => s.move === "back_lift")); assert.deepEqual([gold.move, gold.target, gold.last], ["wall_pushup", 10, 9]);
});
test("when nothing can grow inside its range, the one closest to its top goes past it", () => {
  const log = [did("2026-12-20", "home", ["split_squat", 18], ["back_lift", 13], ["pushup", 21], ["bird_dog", 16])], gold = makeDay({ place: "home", minutes: 15, log, today: T }).stops.find(s => s.oneMore)!;
  assert.deepEqual([gold.move, gold.target, gold.last], ["back_lift", 14, 13]);
});
test("planning the rest again never brings back an exercise you have already done today", () => {
  // knee push-ups are at the top, so "one more" would be a real push-up. But those are already done
  const log = [did("2026-12-20", "home", ["knee_pushup", 12], ["pushup", 8])], day: Day = { place: "home", minutes: 45, avoid: [], resting: [], stops: [{ move: "arm_circles", target: 10, sets: 1, did: [10], warm: true }, { move: "pushup", target: 8, last: 8, sets: 3, did: [8, 8, 8] }] };
  for (const change of [{ avoid: ["legs", "shoulders"] as Muscle[] }, { minutes: 20 }, { minutes: 45 }]) { const ids = rebuild(day, change, log, T).stops.map(s => s.move); assert.equal(new Set(ids).size, ids.length, ids.join(", ")); }
});
test("two perfect years at home, and still nobody is asked for a silly number", () => {
  const log: Log[] = []; let day = "2026-01-01"; for (let k = 0; k < 365; k++, day = addDays(day, 2)) {
    const d = makeDay({ place: "home", minutes: 15, log, today: day }); assert.equal(d.stops.filter(s => s.oneMore).length, 1);
    for (const s of d.stops) assert.ok(s.target <= getMove(s.move)!.to * 2, `workout ${k + 1}: ${s.target} ${s.move}`);
    log.push({ day, place: "home", minutes: 15, stops: d.stops.map(s => ({ move: s.move, target: s.target, did: Array.from({ length: s.sets }, () => s.target), ...(s.oneMore ? { oneMore: true } : {}) })) });
  }
});
test("other stops repeat last time", () => {
  assert.deepEqual(target(getMove("lat_pulldown")!, [did("2026-12-22", "gym", ["lat_pulldown", 10, 35])], false), { move: "lat_pulldown", kg: 35, target: 10, last: 10 });
});
test("past the top of the range, the weight goes up and the reps come down", () => {
  const m = getMove("lat_pulldown")!, t = target(m, [did("2026-12-22", "gym", ["lat_pulldown", m.to, 35])], true);
  assert.equal(t.kg, 35 + m.step!); assert.equal(t.target, m.from);
});
test("at home, past the top of the range the move gets harder", () => {
  const m = getMove("wall_pushup")!; assert.equal(target(m, [did("2026-12-22", "home", ["wall_pushup", m.to])], true).move, "knee_pushup");
});
test("a set that fell short is not pushed further", () => {
  const log: Log[] = [{ day: "2026-12-22", place: "gym", minutes: 45, stops: [{ move: "lat_pulldown", target: 11, did: [11, 9, 7], kg: 35 }] }];
  assert.equal(target(getMove("lat_pulldown")!, log, false).target, 9);
});

test("muscles you trained yesterday are resting, and recover in a few days", () => {
  const log = [did("2026-12-24", "gym", ["leg_press", 10, 60], ["leg_curl", 10, 20])];
  const f = freshness(log, T); assert.ok(f.legs < 50, String(f.legs)); assert.equal(f.arms, 100);
  assert.ok(freshness(log, "2026-12-26").legs > f.legs); assert.equal(freshness(log, "2026-12-29").legs, 100);
});
test("tomorrow's trail leaves today's muscles alone", () => {
  const log = [did("2026-12-24", "gym", ["leg_press", 10, 60], ["leg_curl", 10, 20], ["goblet_squat", 10, 8])];
  assert.ok(!main(makeDay({ place: "gym", minutes: 45, log, today: T })).some(s => getMove(s.move)!.muscle === "legs"));
});

test("swapping keeps the muscle and changes only that stop", () => {
  const d = makeDay({ place: "gym", minutes: 45, log: [], today: T }), i = d.stops.findIndex(s => !s.warm), n = swapStop(d, i, [], T);
  assert.notEqual(n.stops[i].move, d.stops[i].move); assert.equal(getMove(n.stops[i].move)!.muscle, getMove(d.stops[i].move)!.muscle);
  assert.deepEqual(n.stops.filter((_, k) => k !== i), d.stops.filter((_, k) => k !== i)); assert.equal(n.stops.filter(s => s.oneMore).length, 1);
});
test("swapping again and again always gives something", () => {
  let d = makeDay({ place: "home", minutes: 15, log: [], today: T }); const i = d.stops.findIndex(s => !s.warm);
  for (let k = 0; k < 8; k++) { const before = d.stops[i].move; d = swapStop(d, i, [], T); assert.notEqual(d.stops[i].move, before); }
});

test("the food list is simple and complete", () => { assert.ok(FOODS.length >= 25); for (const f of FOODS) assert.ok(f.id && f.name && f.protein >= 0 && f.protein < 40 && ["vegan", "veg", "egg", "meat"].includes(f.kind), f.id); });
const _: Muscle = "legs"; void _;

test("the stop you're on is the first one with sets left", () => {
  const d = makeDay({ place: "gym", minutes: 45, log: [], today: "2026-12-25" }); assert.equal(currentStop(d), 0);
  const one = { ...d, stops: d.stops.map((s, i) => (i === 0 ? { ...s, did: [10] } : i === 1 ? { ...s, did: [10, 9] } : s)) }; assert.equal(currentStop(one), 1);
  assert.equal(currentStop({ ...d, stops: d.stops.map(s => ({ ...s, did: Array(s.sets).fill(10) })) }), d.stops.length);
});
test("moving on early keeps the sets you did", () => {
  const d = makeDay({ place: "gym", minutes: 45, log: [], today: "2026-12-25" }), half = { ...d, stops: d.stops.map((s, i) => (i <= 1 ? { ...s, did: [10] } : s)) }, next = moveOn(half, 1);
  assert.equal(currentStop(next), 2); assert.deepEqual(next.stops[1].did, [10]); assert.equal(moveOn(d, 1), d); // nothing done yet, so nothing to keep
});
test("food respects what Jugnu knows about you", () => {
  const kinds = (facts: string[], day = "2026-12-25") => foodsFor(facts, day).map(f => f.kind);
  assert.ok(kinds(["vegetarian"]).every(k => k === "veg" || k === "vegan")); assert.ok(kinds(["vegan"]).every(k => k === "vegan")); assert.ok(kinds(["vegetarian but eats eggs"]).every(k => k !== "meat"));
  for (const facts of [[], ["vegetarian"], ["vegan"]]) assert.equal(new Set(foodsFor(facts, "2026-12-25").map(f => f.id)).size, 3);
  assert.notDeepEqual(foodsFor([], "2026-12-25"), foodsFor([], "2026-12-26")); // something new each day
  assert.ok(kinds([]).every(k => k !== "meat" && k !== "egg")); // until we know, suggest what everyone eats
});
test("food you can't or don't eat is never suggested", () => {
  const month = Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`), all = (facts: string[]) => month.flatMap(d => foodsFor(facts, d));
  for (const f of ["doesn't eat eggs", "no eggs", "never eats chicken", "doesn’t eat fish"]) assert.ok(all([f]).every(x => x.kind === "veg" || x.kind === "vegan"), f);
  for (const f of ["allergic to peanuts", "can't eat nuts", "no peanuts"]) assert.ok(all([f]).every(x => !/peanut/i.test(x.name)), f);
  for (const f of ["no dairy", "lactose intolerant"]) assert.ok(all([f]).every(x => !/milk|curd|paneer|chaas/i.test(x.name)), f);
  assert.ok(all(["doesn't eat rice"]).every(x => !/rice/i.test(x.name))); assert.ok(all(["vegan, no nuts"]).every(x => x.kind === "vegan" && !/peanut/i.test(x.name)));
  assert.ok(all(["eats eggs", "no peanuts"]).some(x => x.kind === "egg")); // one "no" doesn't switch off the rest
  for (const d of month) assert.equal(new Set(foodsFor(["no dairy", "no peanuts", "doesn't eat rice"], d).map(x => x.id)).size, 3, d);
});
test("a short gym day still has at least two real exercises", () => {
  for (const minutes of [20, 25]) { const d = makeDay({ place: "gym", minutes, log: [], today: "2026-12-25" }), real = d.stops.filter(s => !s.warm && getMove(s.move)!.muscle !== "core"); assert.ok(real.length >= 2, `${minutes} minutes gave ${real.length}`); assert.ok(minutesFor(d.stops) <= minutes * 1.1, `${minutesFor(d.stops)} is too long`); }
});
test("Jugnu only offers what you eat, and leaves the choice open until it knows", () => {
  const ids = (facts: string[]) => FOODS.filter(canEat(facts)).map(f => f.id), has = (facts: string[], id: string) => ids(facts).includes(id);
  assert.equal(ids([]).length, FOODS.length);
  for (const v of ["vegetarian", "Pure veg", "eats vegetarian food"]) { assert.ok(!has([v], "omelette"), v); assert.ok(!has([v], "chicken"), v); assert.ok(has([v], "paneer"), v); }
  assert.ok(!has(["vegan"], "curd")); assert.ok(!has(["jain"], "eggs")); assert.ok(has(["vegetarian", "eats eggs"], "eggs")); assert.ok(!has(["vegetarian", "eats eggs"], "fish"));
  assert.ok(has(["non-vegetarian"], "chicken")); assert.ok(has(["eats non veg"], "fish")); assert.ok(!has(["doesn't eat meat"], "chicken")); assert.ok(has(["doesn't eat meat"], "eggs")); assert.ok(!has(["doesn't eat non-veg"], "eggs")); assert.ok(!has(["allergic to peanuts"], "poha"));
});

// Every mix of sore muscles, place and time. Nobody may ever stand in front of an empty trail.
const mixes = Array.from({ length: 2 ** MUSCLES.length }, (_, n) => MUSCLES.filter((_, i) => n & (1 << i)));
const usesSore = (move: string, avoid: Muscle[]) => { const m = getMove(move)!; return [m.muscle, ...(m.also ?? [])].some(x => avoid.includes(x)); };
test("whatever is sore, there is always something to do", () => {
  for (const place of ["gym", "home"] as const) for (const minutes of [5, 10, 15, 20, 30, 45, 60]) for (const avoid of mixes) {
    const d = makeDay({ place, minutes, avoid, log: [], today: T }); assert.ok(d.stops.length, `${place} ${minutes} ${avoid}`);
    assert.ok(d.gentle || main(d).length, `only a warm-up: ${place} ${minutes} ${avoid}`); assert.ok(main(d).every(s => !usesSore(s.move, avoid)), `${place} ${minutes} ${avoid}`);
  }
});
test("a swap never brings in a muscle that is sore, not even as a helper", () => {
  for (const place of ["gym", "home"] as const) for (const avoid of mixes) { let d = makeDay({ place, minutes: 45, avoid, log: [], today: T }); if (d.gentle) continue;
    for (let i = 0; i < d.stops.length; i++) for (let k = 0; k < 6; k++) { d = swapStop(d, i, [], T); if (!d.stops[i].warm) assert.ok(!usesSore(d.stops[i].move, avoid), `${avoid}: ${d.stops[i].move}`); } }
});
test("when a muscle starts to hurt halfway through an exercise, that exercise ends there", () => {
  const log: Log[] = []; let d = makeDay({ place: "gym", minutes: 45, log, today: T }); const i = d.stops.findIndex(s => !s.warm), m = getMove(d.stops[i].move)!;
  d = { ...d, stops: d.stops.map((s, k) => (k < i ? { ...s, did: [s.target] } : k === i ? { ...s, did: [8] } : s)) };
  const next = rebuild(d, { avoid: [m.muscle] }, log, T); assert.deepEqual(next.stops[i].did, [8]); assert.equal(next.stops[i].sets, 1); assert.ok(currentStop(next) > i);
});
test("moving home halfway leaves the machine behind and keeps the sets you did", () => {
  let d = makeDay({ place: "gym", minutes: 45, log: [], today: T }); const i = d.stops.findIndex(s => getMove(s.move)!.place === "gym");
  d = { ...d, stops: d.stops.map((s, k) => (k < i ? { ...s, did: Array(s.sets).fill(s.target) } : k === i ? { ...s, did: [8] } : s)) };
  const next = rebuild(d, { place: "home", minutes: 15 }, [], T); assert.equal(next.stops[i].sets, 1); assert.ok(next.stops.slice(i + 1).every(s => getMove(s.move)!.place !== "gym"));
});
test("a step up never repeats an exercise that is already on the trail", () => {
  // someone who does wall push-ups at the top of the range, and knee push-ups too
  const full = (id: string) => ({ move: id, target: getMove(id)!.to, did: Array(3).fill(getMove(id)!.to) }), log: Log[] = [{ day: "2026-12-20", place: "home", minutes: 30, stops: [full("wall_pushup"), full("knee_pushup"), full("chair_squat"), full("squat"), full("glute_bridge"), full("single_bridge")] }];
  for (const minutes of [15, 20, 30, 45]) for (const avoid of mixes) { const d = makeDay({ place: "home", minutes, avoid, log, today: T }); const ids = d.stops.map(s => s.move); assert.equal(new Set(ids).size, ids.length, `${minutes} ${avoid}: ${ids}`);
    for (let i = 0; i < d.stops.length; i++) { const x = swapStop(d, i, log, T).stops.map(s => s.move); assert.equal(new Set(x).size, x.length, `swap ${i} of ${ids}: ${x}`); } }
});
test("a trail fills the time you have, up to what makes sense in that place", () => {
  for (const [place, times] of [["gym", [20, 30, 45, 60, 90]], ["home", [10, 15, 20, 30, 45]]] as const) for (const minutes of times) { const d = makeDay({ place, minutes, log: [], today: T }), real = minutesFor(d.stops); assert.ok(real >= minutes * 0.72 && real <= minutes * 1.1, `${place} ${minutes}: ${real.toFixed(1)}`); }
  assert.equal(makeDay({ place: "home", minutes: 90, log: [], today: T }).minutes, 45);
});
test("the title never promises more minutes than there are", () => {
  assert.equal(lengthOf(makeDay({ place: "gym", minutes: 45, log: [], today: T })), 45);
  const d = makeDay({ place: "home", minutes: 30, avoid: ["legs", "back", "chest", "shoulders"], log: [], today: T }); assert.ok(lengthOf(d) <= minutesFor(d.stops) + 5, `${lengthOf(d)} for ${minutesFor(d.stops)}`); assert.ok(lengthOf(d) >= 5);
});
test("a swap brings the same exercise whatever you did before, so Jugnu can say its name", () => {
  // every move done at the top of its range: this is when "one more" would jump to a harder version
  const top: Log[] = MOVES.filter(m => !m.warm).map((m, k) => did(addDays(T, -20 - k), m.place === "gym" ? "gym" : "home", [m.id, m.to, m.kg]));
  for (const place of ["gym", "home"] as const) for (const minutes of [15, 45]) { const d = makeDay({ place, minutes, log: top, today: T });
    for (let i = 0; i < d.stops.length; i++) for (const oneMore of [true, false]) { const x = { ...d, stops: d.stops.map((s, k) => (k === i && !s.warm && oneMore ? { ...s, oneMore } : s)) };
      assert.equal(swapStop(x, i, top, T).stops[i].move, swapStop(x, i, [], "").stops[i].move, `${place} ${minutes}: ${d.stops[i].move}`); } }
});
