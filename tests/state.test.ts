import test from "node:test"; import assert from "node:assert/strict";
import { dayKey, addDays } from "../lib/dates.ts";
import { MUSCLES } from "../lib/moves.ts";
import { makeDay, type Log } from "../lib/plan.ts";
import { complete, fresh, isPlanned, missedDays, needed, newTrail, openCase, openDay, roll, sane, setDays, setPlace, settle, whereAmI, worked, type State } from "../lib/state.ts";

// Monday, Tuesday, Thursday, Friday. 25 December 2026 is a Friday.
const DAYS = [1, 2, 4, 5], FRI = "2026-12-25", SAT = "2026-12-26";
const log = (day: string): Log => ({ day, place: "gym", minutes: 45, stops: [{ move: "lat_pulldown", target: 10, did: [10, 10, 10], kg: 35 }] });
const me = (over: Partial<State> = {}): State => ({ ...fresh(), lang: "hi-IN", days: DAYS, began: "2026-12-01", streak: 23, best: 23, log: [log("2026-12-24")], ...over });
const doSome = (s: State, n = 2): State => ({ ...s, day: { ...s.day!, stops: s.day!.stops.map((x, i) => (i < n ? { ...x, did: Array(x.sets).fill(x.target) } : x)) } });

test("a day ends at three in the morning, so a late workout still counts for the evening", () => {
  assert.equal(dayKey(new Date(2026, 11, 25, 23, 59)), FRI); assert.equal(dayKey(new Date(2026, 11, 26, 2, 59)), FRI); assert.equal(dayKey(new Date(2026, 11, 26, 3, 0)), SAT); assert.equal(dayKey(new Date(2027, 0, 1, 1, 0)), "2026-12-31");
});

test("a new training day never counts for the past", () => {
  const s = me({ log: [log("2026-12-21")], days: [1, 5] }), after = setDays(s, [1, 3, 5], FRI); // Wednesday went by before it was a training day
  assert.deepEqual(missedDays(after, FRI), []); assert.deepEqual(missedDays(after, "2026-12-29"), [FRI, "2026-12-28"]);
});
test("making today a training day brings today's trail, and taking it away brings the rest day back", () => {
  const rest = openDay(me({ log: [log(FRI)] }), SAT); assert.equal(whereAmI(rest, SAT), "rest"); assert.equal(rest.day, null);
  const on = openDay(setDays(rest, [1, 6], SAT), SAT); assert.equal(whereAmI(on, SAT), "trail"); assert.ok(on.day!.stops.length > 2);
  const off = openDay(setDays(on, [1], SAT), SAT); assert.equal(off.day, null); assert.equal(whereAmI(off, SAT), "rest");
});
test("a workout you've begun stays, whatever you change in settings", () => {
  const s = doSome(openDay(me(), FRI)); assert.equal(setDays(s, [1], FRI).day, s.day); assert.equal(setPlace(s, "home", FRI).day, s.day);
});
test("changing the track plans today again, unless today pays for a deal", () => {
  const s = openDay(me(), FRI); assert.equal(setPlace(s, "home", FRI).day!.place, "home"); assert.equal(setPlace(s, "home", FRI).place, "home");
  const deal = { ...s, day: { ...newTrail({ ...s, place: "home" }, FRI), deal: { text: "x" } } }; assert.equal(setPlace(deal, "home", FRI).day, deal.day);
});

test("today's trail is there as soon as today needs one, and only then", () => {
  assert.ok(openDay(me(), FRI).day); assert.equal(openDay(me({ began: null }), FRI).day, null); assert.equal(openDay(me(), "2026-12-29").day, null); // a hearing comes first
  assert.equal(openDay(me({ log: [log(FRI)] }), FRI).day, null); const s = openDay(me(), FRI); assert.equal(openDay(s, FRI), s);
});
test("a day is only owed when it's planned and nothing has happened yet", () => {
  assert.equal(needed(me(), FRI), true); assert.equal(needed(me(), SAT), false); assert.equal(needed(me({ log: [log(FRI)] }), FRI), false);
  assert.equal(needed(settle(me(), { days: [FRI], on: FRI, result: "dismissed", text: "" }), FRI), false);
});

const five = (s: State): State => ({ ...s, day: { ...makeDay({ place: "home", minutes: 5, log: s.log, today: FRI }), date: FRI, deal: { text: "It rained", audio: "data:x" } } });
test("a deal of five minutes is written down when the trail is finished", () => {
  const s = complete(doSome(five(me()), 9)); assert.deepEqual(s.cases, [{ days: [FRI], on: FRI, result: "paid", text: "It rained", audio: "data:x" }]); assert.equal(s.log.length, 2); assert.equal(s.streak, 24); assert.equal(s.day, null);
});
test("half a deal at the end of the day is written down too", () => { const s = roll(doSome(five(me()), 2), SAT); assert.equal(s.log.length, 2); assert.equal(s.cases.length, 1); assert.equal(s.cases[0].result, "paid"); });
test("a deal nobody started is gone the next day, and the hearing waits", () => { const s = roll(five(me()), SAT); assert.equal(s.cases.length, 0); assert.deepEqual(openCase(s, SAT)?.days, [FRI]); });
test("a gentle day counts even though it is only warm-ups", () => {
  const s = { ...me(), day: { ...makeDay({ place: "home", minutes: 15, avoid: [...MUSCLES], log: [], today: FRI }), date: FRI } }; assert.equal(worked(s.day), false); assert.equal(worked(doSome(s, 1).day), true); assert.equal(roll(doSome(s, 3), SAT).streak, 24);
});
test("a warm-up alone doesn't count on a normal day", () => { const s = doSome(openDay(me(), FRI), 1); assert.equal(worked(s.day), false); assert.equal(roll(s, SAT).streak, 23); });
test("when the clock of the phone goes back, the workout comes with it", () => {
  const s = doSome({ ...me(), day: newTrail(me(), SAT) }), back = openDay(s, FRI); assert.equal(back.day!.date, FRI); assert.equal(back.day!.stops[0].did.length, 1);
});

test("every workout keeps its tree, even after years", () => {
  let s = me({ log: [], streak: 0, began: "2020-01-01" }), n = 0; for (let i = 0; i < 900; i++) { const d = addDays("2020-01-01", i); if (isPlanned(DAYS, d) && ++n) s = complete({ ...s, day: { ...makeDay({ place: "home", minutes: 5, log: [], today: d }), date: d, stops: [{ move: "squat", target: 5, sets: 1, did: [5] }] } }); }
  assert.ok(n > 500); assert.equal(s.log.length, n); assert.equal(s.streak, n);
});

test("saved data comes back exactly as it was", () => { const s = settle(doSome(openDay(me({ facts: [{ text: "शाकाहारी", en: "vegetarian" }] }), FRI)), { days: ["2026-12-22"], on: "2026-12-23", result: "paid", text: "x", audio: "data:a" }); assert.deepEqual(sane(JSON.parse(JSON.stringify(s))), s); });
test("damaged data never locks anyone out, and whatever is still good is kept", () => {
  const good = me(), bad: [string, unknown][] = [["nothing", null], ["a word", "hello"], ["a list", []], ["no version", { ...good, v: 1 }], ["log", { ...good, log: null }], ["log entries", { ...good, log: [null, 5, { day: "x" }, log("2026-12-24"), { ...log("2026-12-23"), stops: "?" }] }], ["cases", { ...good, cases: [{ on: 5 }, null] }], ["facts", { ...good, facts: "vegetarian" }],
    ["days", { ...good, days: [] }], ["wrong days", { ...good, days: [9, "1", 2] }], ["streak", { ...good, streak: "many", best: null }], ["place", { ...good, place: "moon" }], ["language", { ...good, lang: 5 }], ["began", { ...good, began: {} }], ["a day without stops", { ...good, day: { date: FRI } }], ["a stop nobody knows", { ...good, day: { date: FRI, place: "gym", minutes: 45, avoid: [], resting: [], stops: [{ move: "gone", target: 5, sets: 1, did: [] }] } }]];
  for (const [what, x] of bad) { const s = sane(x); assert.equal(s.v, 2, what); assert.ok(s.days.length > 0 && s.days.every(d => d >= 0 && d <= 6), what); assert.ok(Array.isArray(s.log) && Array.isArray(s.cases) && Array.isArray(s.facts), what); assert.ok(Number.isFinite(s.streak) && Number.isFinite(s.best), what); const o = openDay({ ...s, days: [0, 1, 2, 3, 4, 5, 6], began: s.began ?? FRI }, FRI); assert.ok(o.day!.stops.length > 0, what); }
  assert.equal(sane({ ...good, log: null }).streak, 23); assert.equal(sane(bad[5][1]).log.length, 1); assert.deepEqual(sane({ ...good, days: [9, "1", 2] }).days, [2]);
});
