import test from "node:test"; import assert from "node:assert/strict";
import { addDays, dayDiff, weekday } from "../lib/dates.ts";
import { fresh, finish, settle, missedDays, nextPlanned, isPlanned, openCase, logOf, roll, whereAmI, type State } from "../lib/state.ts";
import { courtPrompt, decide, matched, oldExcuses, sceneFrom } from "../lib/court.ts";
import { makeGuard } from "../lib/guard.ts";
import type { Log } from "../lib/plan.ts";

// Monday, Tuesday, Thursday, Friday. 25 December 2026 is a Friday.
const DAYS = [1, 2, 4, 5], FRI = "2026-12-25";
const log = (day: string): Log => ({ day, place: "gym", minutes: 45, stops: [{ move: "lat_pulldown", target: 10, did: [10, 10, 10], kg: 35 }] });
const me = (over: Partial<State> = {}): State => ({ ...fresh(), lang: "hi-IN", days: DAYS, began: "2026-12-01", streak: 23, log: [log("2026-12-24")], ...over });

test("dates", () => { assert.equal(weekday(FRI), 5); assert.equal(addDays(FRI, 7), "2027-01-01"); assert.equal(dayDiff("2026-12-24", FRI), 1); });
test("planned days", () => { assert.ok(isPlanned(DAYS, FRI)); assert.ok(!isPlanned(DAYS, "2026-12-26")); assert.equal(nextPlanned(DAYS, FRI), "2026-12-28"); });

test("rest days never count as missed", () => assert.deepEqual(missedDays(me({ log: [log(FRI)] }), "2026-12-27"), []));
test("today isn't missed until it's over", () => { assert.deepEqual(missedDays(me(), FRI), []); assert.deepEqual(missedDays(me(), "2026-12-26"), [FRI]); });
test("the days before you joined are never missed", () => assert.deepEqual(missedDays(me({ log: [], streak: 0, began: FRI }), FRI), []));
test("someone who hasn't started yet has no streak to defend", () => assert.deepEqual(missedDays(me({ log: [], streak: 0, began: "2026-12-20" }), FRI), []));

test("three weeks away is one case, and the streak is still there", () => {
  const s = me(), c = openCase(s, "2027-01-15"); assert.equal(c?.days.length, 12); assert.equal(c?.days[0], FRI); assert.equal(s.streak, 23);
  const after = settle(s, { days: c!.days, on: "2027-01-15", result: "dismissed", text: "" }); assert.equal(after.streak, 23); assert.equal(openCase(after, "2027-01-15"), null);
});
test("a good reason and a paid deal both keep the streak", () => {
  for (const result of ["dismissed", "paid"] as const) assert.equal(settle(me(), { days: [FRI], on: "2026-12-26", result, text: "x" }).streak, 23);
});
test("only turning the deal down resets it", () => { const s = settle(me(), { days: [FRI], on: "2026-12-26", result: "lost", text: "x" }); assert.equal(s.streak, 0); assert.equal(s.best, 23); });
test("telling the court today means tomorrow has no case", () => {
  const s = settle(me(), { days: [FRI], on: FRI, result: "dismissed", text: "fever", health: true }); assert.equal(openCase(s, "2026-12-26"), null);
});
test("nothing on the phone says that a case was about health", () => {
  const s = settle(me(), { days: [FRI], on: FRI, result: "dismissed", text: "I had a fever", audio: "data:x", health: true });
  assert.deepEqual(s.cases, [{ days: [FRI], on: FRI, result: "dismissed", text: "" }]); assert.deepEqual(oldExcuses(s.cases), []);
});
test("health reasons keep the streak but leave no words or recording behind", () => {
  const s = settle(me(), { days: [FRI], on: FRI, result: "dismissed", text: "I had a fever", audio: "data:x", health: true });
  assert.equal(s.cases[0].text, ""); assert.equal(s.cases[0].audio, undefined); assert.deepEqual(oldExcuses(s.cases), []);
});
test("old excuses can come back as evidence, newest first", () => {
  let s = settle(me(), { days: ["2026-12-08"], on: "2026-12-09", result: "paid", text: "It was raining", audio: "data:a" });
  s = settle(s, { days: ["2026-12-14"], on: "2026-12-15", result: "dismissed", text: "Exam", audio: "data:b" });
  assert.deepEqual(oldExcuses(s.cases).map(c => c.text), ["Exam", "It was raining"]);
});
test("only a few recordings are kept, so the phone never fills up", () => {
  let s = me(); for (let i = 1; i <= 12; i++) s = settle(s, { days: [`2026-11-${String(i).padStart(2, "0")}`], on: "2026-12-01", result: "paid", text: "x" + i, audio: "data:" + i });
  assert.equal(s.cases.length, 12); assert.equal(s.cases.filter(c => c.audio).length, 6); assert.equal(s.cases.at(-1)?.audio, "data:12");
});

test("finishing a trail adds to the streak and plants a tree", () => { const s = finish(me(), log(FRI)); assert.equal(s.streak, 24); assert.equal(s.log.length, 2); assert.equal(s.day, null); });
test("a second workout on the same day adds a tree but not to the streak", () => { const s = finish(finish(me(), log(FRI)), log(FRI)); assert.equal(s.streak, 24); assert.equal(s.log.length, 3); });
test("the best streak is remembered", () => assert.equal(finish(me({ best: 10 }), log(FRI)).best, 24));

test("needing rest always wins", () => { assert.equal(decide({ rest: 0.95, helpless: 0 }), "dismissed"); assert.equal(decide({ rest: 0.4, helpless: 0 }), "dismissed"); });
test("couldn't help it wins, a weak excuse gets a deal", () => { assert.equal(decide({ rest: 0, helpless: 2.8 }), "dismissed"); assert.equal(decide({ rest: 0.02, helpless: 0.5 }), "deal"); });
test("if the judge isn't sure, you win", () => { assert.equal(decide({ rest: 0.1, helpless: 1.4 }), "dismissed"); assert.equal(decide({ rest: NaN, helpless: NaN }), "dismissed"); });
test("finds which old excuse was reused", () => {
  assert.equal(matched({ choice: "e1", confidence: 0.9 }, 2), 1); assert.equal(matched({ choice: "new", confidence: 0.9 }, 2), null);
  assert.equal(matched({ choice: "e0", confidence: 0.3 }, 2), null); assert.equal(matched({ choice: "e7", confidence: 0.9 }, 2), null); assert.equal(matched(undefined, 0), null);
});

test("one person can't use up the day's credits", () => { const g = makeGuard(2, 10); assert.deepEqual([g("a", "d1"), g("a", "d1"), g("a", "d1"), g("b", "d1")], [true, true, false, true]); });
test("the daily limit covers everyone and resets the next day", () => { const g = makeGuard(5, 2); assert.deepEqual([g("a", "d1"), g("b", "d1"), g("c", "d1"), g("c", "d2")], [true, true, false, true]); });

const SAT = "2026-12-26", trail = (date: string, did: number[][], extra: object = {}): State["day"] => ({ date, place: "gym", minutes: 45, avoid: [], resting: [], stops: [["arm_circles", true], ["leg_press", false], ["plank", false]].map(([move, warm], i) => ({ move: move as string, target: 10, sets: warm ? 1 : 3, did: did[i] ?? [], ...(warm ? { warm: true } : {}) })), ...extra });
test("an extra workout on a rest day grows a tree, but the streak counts planned days only", () => { const s = finish(me(), log(SAT)); assert.equal(s.streak, 23); assert.equal(s.log.length, 2); });
test("the very first workout always starts the streak", () => assert.equal(finish(me({ streak: 0, log: [] }), log(SAT)).streak, 1));
test("only what you really did is written down", () => { const l = logOf(trail(FRI, [[10], [10, 9]])!); assert.deepEqual(l.stops.map(s => [s.move, s.did]), [["arm_circles", [10]], ["leg_press", [10, 9]]]); assert.equal(l.day, FRI); });
test("a workout you left halfway still counts for the day you did it", () => { const s = roll(me({ day: trail(FRI, [[10], [10]]) }), SAT); assert.equal(s.streak, 24); assert.equal(s.log.at(-1)!.day, FRI); assert.equal(s.day, null); assert.deepEqual(missedDays(s, "2026-12-27"), []); });
test("only warming up isn't a workout", () => { const s = roll(me({ day: trail(FRI, [[10]]) }), SAT); assert.equal(s.streak, 23); assert.equal(s.day, null); assert.deepEqual(missedDays(s, SAT), [FRI]); });
test("today's trail is left alone", () => { const s = me({ day: trail(FRI, [[10], [10]]) }); assert.equal(roll(s, FRI), s); });
test("which screen today shows", () => {
  assert.equal(whereAmI(me(), FRI), "trail"); assert.equal(whereAmI(me(), SAT), "washed"); assert.equal(whereAmI(finish(me(), log(FRI)), FRI), "done"); assert.equal(whereAmI(finish(me(), log(FRI)), SAT), "rest");
  assert.equal(whereAmI({ ...finish(me(), log(FRI)), day: trail(SAT, []) }, SAT), "trail"); // chose to train on a rest day
  assert.equal(whereAmI(settle(me(), { days: [FRI], on: FRI, result: "dismissed", text: "x" }), FRI), "excused");
  assert.equal(whereAmI(me({ streak: 0, log: [] }), SAT), "rest");
});
test("after a hearing on a planned day, you can still walk today's trail", () => assert.equal(whereAmI(settle(me(), { days: [FRI], on: "2026-12-28", result: "paid", text: "x" }), "2026-12-28"), "trail"));
test("the court speaks plainer English when a machine translates it", () => {
  const o = { language: "English", streak: 23, verdict: "deal" as const, health: false, early: false };
  assert.match(courtPrompt({ ...o, plain: true }), /twenty squats now, and all 23 workouts stay safe/); assert.match(courtPrompt({ ...o, plain: true }), /Never write "streak"/);
  assert.match(courtPrompt({ ...o, early: true, plain: true }), /five minutes at home today, and all 23 workouts stay safe/); assert.match(courtPrompt(o), /the streak lives/);
});
test("the same excuse a second time has to be a stronger one", () => {
  assert.equal(decide({ rest: 0.03, helpless: 1.4 }), "dismissed"); assert.equal(decide({ rest: 0.03, helpless: 1.4 }, true), "deal"); // rain, again
  assert.equal(decide({ rest: 0.03, helpless: 1.87 }, true), "dismissed"); assert.equal(decide({ rest: 0.7, helpless: 0.2 }, true), "dismissed"); assert.equal(decide({ rest: NaN, helpless: NaN }, true), "dismissed");
  assert.equal(matched({ choice: "e0", confidence: 0.56 }, 2), null); assert.equal(matched({ choice: "e0", confidence: 0.8 }, 2), 0);
});
test("the court hears how we talk", () => { const p = courtPrompt({ language: "Hindi", streak: 23, verdict: "deal", health: false, early: false, tone: { other: "other one", jugnu: "jugnu one", judge: "judge one" } }); for (const x of ["other one", "jugnu one", "judge one"]) assert.ok(p.includes(x)); });
test("the scene is read from three plain lines", () => {
  const ok = { other: "जज साहब, पाँच मिनट भी नहीं?", jugnu: "लगातार 23 वर्कआउट।", judge: "केस ख़ारिज: आराम कीजिए।" };
  assert.deepEqual(sceneFrom(`LAWYER: ${ok.other}\nJUGNU: ${ok.jugnu}\nJUDGE: ${ok.judge}`), ok);
  assert.deepEqual(sceneFrom(`Here it is:\n\n**Lawyer:** "${ok.other}"\n\n**Jugnu:** “${ok.jugnu}”\n**Judge** : ${ok.judge}\n`), ok);
  assert.equal(sceneFrom(`LAWYER: a\nJUGNU: b`), null); assert.equal(sceneFrom(""), null); assert.equal(sceneFrom("LAWYER:\nJUGNU: b\nJUDGE: c"), null);
  assert.equal(sceneFrom(`LAWYER: ${"a".repeat(900)}\nJUGNU: b\nJUDGE: c`), null); // far too long to be a line
  assert.match(courtPrompt({ language: "Hindi", streak: 23, verdict: "deal", health: false, early: false }), /LAWYER: .*\nJUGNU: .*\nJUDGE: /);
});
