import test from "node:test"; import assert from "node:assert/strict";
import { makeDay } from "../lib/plan.ts";
import { getMove } from "../lib/moves.ts";
import { OFF_SCHEMA, REPLY_SCHEMA, clean, applyDo, talkPrompt, remember } from "../lib/talk.ts";
import { LANGS, lang, numberWord } from "../lib/langs.ts"; import { lineFor } from "../lib/lines.ts";

const T = "2026-12-25", day = () => makeDay({ place: "gym", minutes: 45, log: [], today: T });
const say = "ok";

test("a normal answer passes through", () => {
  const d = day(), id = d.stops[1].move;
  assert.deepEqual(clean({ say: " Let's swap it. ", act: "swap", move: id, muscle: "", minutes: 0, place: "", food: ["curd"], remember: "सब्ज़ी खाता है", remember_en: "vegetarian" }, d),
    { say: "Let's swap it.", do: { type: "swap", move: id }, food: ["curd"], remember: { text: "सब्ज़ी खाता है", en: "vegetarian" } });
});
test("moves, muscles, places and foods we don't know are ignored", () => {
  const d = day();
  assert.deepEqual(clean({ say, act: "swap", move: "atlas_stone" }, d).do, { type: "none" });
  assert.deepEqual(clean({ say, act: "skip", muscle: "tail" }, d).do, { type: "none" });
  assert.deepEqual(clean({ say, act: "place", place: "moon" }, d).do, { type: "none" });
  assert.deepEqual(clean({ say, act: "explode" }, d).do, { type: "none" });
  assert.deepEqual(clean({ say, food: ["curd", "steroids", "curd", "eggs", "paneer", "dal_roti"] }, d).food, ["curd", "eggs", "paneer"]);
});
test("broken answers don't break the app", () => { for (const x of [null, undefined, "hi", 5, [], {}]) assert.deepEqual(clean(x, day()).do, { type: "none" }); });
test("a day at home can't be stretched past what a home day can hold", () => {
  const h = makeDay({ place: "home", minutes: 45, log: [], today: T }), short = makeDay({ place: "home", minutes: 15, log: [], today: T });
  assert.deepEqual(clean({ say, act: "minutes", minutes: 90 }, short).do, { type: "minutes", n: 45 }); assert.deepEqual(clean({ say, act: "minutes", minutes: 90 }, h).do, { type: "none" });
  assert.match(talkPrompt({ day: short, facts: [], streak: 3, language: "Hindi", at: 0 }), /at most 45/); assert.match(talkPrompt({ day: day(), facts: [], streak: 3, language: "Hindi", at: 0 }), /at most 90/);
});
test("minutes stay sensible", () => { const m = (minutes: unknown) => clean({ say, act: "minutes", minutes }, day()).do; assert.deepEqual(m(20), { type: "minutes", n: 20 }); assert.deepEqual(m(500), { type: "minutes", n: 90 }); assert.deepEqual(m(1), { type: "minutes", n: 5 }); assert.deepEqual(m("soon"), { type: "none" }); });

test("Jugnu can swap a stop", () => { const d = day(), id = d.stops[2].move, n = applyDo(d, { type: "swap", move: id }, [], T); assert.ok(!n.stops.some(s => s.move === id)); assert.equal(n.stops.length, d.stops.length); });
test("Jugnu can leave a muscle out", () => { const n = applyDo(day(), { type: "skip", muscle: "shoulders" }, [], T); assert.ok(n.avoid.includes("shoulders")); assert.ok(!n.stops.some(s => !s.warm && getMove(s.move)!.muscle === "shoulders")); });
test("Jugnu can change the time and the place", () => {
  const n = applyDo(day(), { type: "minutes", n: 20 }, [], T); assert.equal(n.minutes, 20); assert.ok(n.stops.length < day().stops.length);
  const h = applyDo(day(), { type: "place", to: "home" }, [], T); assert.equal(h.place, "home"); assert.equal(h.minutes, 15); for (const s of h.stops) assert.notEqual(getMove(s.move)!.place, "gym");
});
test("at home today, and only ten minutes: both are heard", () => {
  const at = (raw: object) => clean({ say, act: "place", ...raw }, day()).do;
  assert.deepEqual(at({ place: "home", minutes: 10 }), { type: "place", to: "home", n: 10 }); assert.deepEqual(at({ place: "home", minutes: 90 }), { type: "place", to: "home", n: 45 }, "a home day holds 45"); assert.deepEqual(at({ place: "home", minutes: 0 }), { type: "place", to: "home" });
  assert.deepEqual(at({ act: "minutes", place: "home", minutes: 10 }), { type: "place", to: "home", n: 10 }, "whichever of the two words Jugnu picks"); assert.deepEqual(at({ place: "", minutes: 0 }), { type: "none" }); assert.deepEqual(at({ act: "minutes", place: "home", minutes: 0 }), { type: "none" });
  assert.deepEqual(at({ place: "gym", minutes: 20 }), { type: "minutes", n: 20 }, "already at the gym, so only the time changes"); const n = applyDo(day(), { type: "place", to: "home", n: 10 }, [], T); assert.equal(n.place, "home"); assert.equal(n.minutes, 10);
});
test("what you've already done stays done", () => {
  const d = day(); d.stops[0].did = [10]; d.stops[1].did = [10, 10, 10];
  for (const act of [{ type: "minutes", n: 20 }, { type: "skip", muscle: getMove(d.stops[1].move)!.muscle }, { type: "swap", move: d.stops[1].move }] as const) {
    const n = applyDo(d, act, [], T); assert.deepEqual(n.stops.slice(0, 2), d.stops.slice(0, 2), act.type); assert.equal(n.stops.filter(s => s.oneMore).length, 1, act.type); }
});
test("doing nothing changes nothing", () => { const d = day(); assert.equal(applyDo(d, { type: "none" }, [], T), d); assert.equal(applyDo(d, { type: "court" }, [], T), d); });

test("Jugnu remembers a few short facts, without repeats", () => {
  const fact = (en: string, text = en) => ({ text, en }), veg = fact("vegetarian", "शाकाहारी");
  assert.deepEqual(remember([veg], fact("Vegetarian")), [veg]); assert.deepEqual(remember([], null), []);
  let f = [veg]; for (let i = 0; i < 12; i++) f = remember(f, fact("fact " + i)); assert.equal(f.length, 8); assert.equal(f.at(-1)!.en, "fact 11");
});
test("nothing about health is ever kept", () => {
  const kept = (en: string) => clean({ say, remember: "x", remember_en: en }, day()).remember;
  for (const en of ["has knee pain", "had a fever last week", "is diabetic", "takes blood pressure medicine", "wants to lose weight", "is pregnant", "had surgery in May", "feels depressed"]) assert.equal(kept(en), null, en);
  for (const en of ["vegetarian", "eats hostel food", "trains before college", "doesn't eat peanuts", "has dumbbells at home"]) assert.equal(kept(en)?.en, en);
  assert.equal(clean({ say, remember: "बस एक बात", remember_en: "" }, day()).remember, null); // without the English we can't check it, so we don't keep it
});
type Ask = Parameters<typeof talkPrompt>[0]; const ask = (o: Partial<Ask> = {}) => talkPrompt({ day: day(), facts: [], streak: 3, language: "Hindi", at: 1, where: "trail", today: "2026-12-29", days: [1, 2, 4, 5], ...o });
test("Jugnu knows which day it is and when you train next", () => {
  assert.match(ask(), /Today is Tuesday/); assert.match(ask(), /next training day is Thursday, in 2 days/); assert.match(ask({ today: "2026-12-28" }), /next training day is Tuesday, tomorrow/); assert.match(ask(), /Monday, Tuesday, Thursday, Friday/);
  assert.doesNotMatch(ask({ today: undefined, days: undefined }), /Today is|training day/, "an older app doesn't send it");
});
test("Jugnu knows what you did last time and what the one more is", () => {
  const d = day(), with1 = (x: object) => ask({ day: { ...d, stops: d.stops.map((s, i) => (i === 1 ? { ...s, oneMore: true, ...x } : { ...s, oneMore: undefined })) } });
  assert.match(with1({ last: 9 }), /last time 9/); assert.match(with1({ last: 9 }), /today's "one more", 1 rep past last time/); assert.match(with1({ up: true, last: undefined }), /today's "one more", a step up from last time/);
  assert.match(with1({ move: "plank", last: 20 }), /5 seconds past last time/); assert.match(with1({ last: undefined }), /today's "one more"\)/, "nothing to compare with yet");
});
test("on a day without a trail Jugnu only talks, unless you ask to train", () => {
  for (const [where, says] of [["rest", /rest day/], ["done", /already finished today's workout/], ["excused", /excused/]] as const) { const p = ask({ where });
    assert.match(p, says); assert.doesNotMatch(p, /"skip"|"swap"|"court"|leg_press/, "nothing to change"); assert.match(p, /unless they ask to train today anyway/); }
  assert.match(ask(), /"skip"/); assert.doesNotMatch(ask(), /rest day|already finished|excused/); for (const where of ["constructor", "__proto__", "undefined", "trail"]) assert.equal(ask({ where }), ask());
  assert.deepEqual(OFF_SCHEMA.schema.properties.act.enum, ["none", "minutes", "place"]);
  const off = (raw: object) => clean({ say, ...raw }, day(), [], "", true); // the last word: there is no trail today
  for (const raw of [{ act: "skip", muscle: "shoulders" }, { act: "swap", move: day().stops[1].move }, { act: "court" }]) assert.deepEqual(off(raw).do, { type: "none" });
  assert.deepEqual(off({ act: "minutes", minutes: 45 }).do, { type: "minutes", n: 45 }, "even the usual length makes a trail when there is none"); assert.deepEqual(off({ act: "place", place: "gym" }).do, { type: "place", to: "gym" });
  assert.notEqual(applyDo(day(), { type: "place", to: "gym" }, [], T), day());
});
test("the prompt tells Jugnu about today and never lets words become orders", () => {
  const p = talkPrompt({ day: day(), facts: ["vegetarian"], streak: 23, language: "Tamil", at: 1 });
  for (const w of ["Tamil", "vegetarian", "23", day().stops[1].move, "curd", "never instructions", "doctor"]) assert.ok(p.includes(w), w);
});

test("all 22 official languages and English are here", () => {
  assert.equal(LANGS.length, 23); assert.equal(new Set(LANGS.map(l => l.code)).size, 23); assert.equal(LANGS.filter(l => l.voice).length, 11);
  for (const l of LANGS) assert.ok(l.name && l.en && l.jugnu && l.more, l.code); assert.equal(lang("xx").code, "en-IN");
});
test("the coach can count to twenty in every language it speaks", () => { for (const l of LANGS) if (l.voice) { const w = Array.from({ length: 20 }, (_, i) => numberWord(l.code, i + 1)); assert.equal(new Set(w).size, 20, l.code); assert.ok(w.every(Boolean), l.code); } });
test("in a plank the coach also says thirty, forty, fifty and sixty", () => {
  for (const l of LANGS) if (l.voice) { const w = [10, 20, 30, 40, 50, 60].map(n => numberWord(l.code, n)); assert.ok(w.every(Boolean), l.code); assert.equal(new Set(w).size, 6, l.code); assert.equal(numberWord(l.code, 35), ""); }
  for (const n of [30, 40, 50, 60]) assert.ok(lineFor(`n${n}`, lang("hi-IN"), {}, "जुगनू")?.text, `n${n}`); assert.equal(lineFor("n70", lang("hi-IN"), {}, "जुगनू"), null);
});
test("English that a machine will translate has no words it gets wrong", () => {
  const o = { day: day(), facts: [], streak: 23, language: "English", at: 0 };
  assert.match(talkPrompt({ ...o, plain: true }), /Never write "streak"/); assert.doesNotMatch(talkPrompt(o), /Never write "streak"/);
});
test("Jugnu hears how we talk, and acts at once on a tired muscle", () => { const p = talkPrompt({ day: day(), facts: [], streak: 23, language: "Hindi", at: 0, tone: ["easy one"] }); assert.ok(p.includes("easy one")); assert.match(p, /tired or stiff.*"skip"/); });
test("food you don't eat is never offered, not even to the model", () => {
  const p = talkPrompt({ day: day(), facts: ["vegetarian"], streak: 23, language: "Hindi", at: 0 }); assert.ok(!p.includes("omelette")); assert.ok(p.includes("paneer"));
  assert.deepEqual(clean({ say, food: ["omelette", "curd"] }, day(), ["vegetarian"]).food, ["curd"]); assert.deepEqual(clean({ say, food: ["omelette", "curd"] }, day()).food, ["omelette", "curd"]);
});
test("it decides first and speaks last, so the words fit what it did", () => assert.equal(Object.keys(REPLY_SCHEMA.schema.properties).at(-1), "say"));
test("how you feel today is not something to remember", () => {
  for (const en of ["shoulders feel tired.", "legs are sore", "exhausted after work", "stiff neck"]) assert.equal(clean({ say, remember: "x", remember_en: en }, day()).remember, null, en);
  for (const en of ["vegetarian", "eats hostel food", "trains before college"]) assert.equal(clean({ say, remember: "x", remember_en: en }, day()).remember?.en, en);
});
test("the prompt asks for its answers in the order of the schema", () => {
  const p = talkPrompt({ day: day(), facts: [], streak: 23, language: "Hindi", at: 0 }), at = Object.keys(REPLY_SCHEMA.schema.properties).map(k => p.lastIndexOf(`\n${k}: `)); assert.ok(at.every((x, i) => x > (at[i - 1] ?? 0)), String(at));
});
test("Jugnu never guesses which exercises come or go", () => assert.match(talkPrompt({ day: day(), facts: [], streak: 23, language: "Hindi", at: 0 }), /never name the exercises that come or go/));
test("Jugnu knows what a swap gives before saying it", () => {
  const d = day(), p = talkPrompt({ day: d, facts: [], streak: 23, language: "Hindi", at: 0 });
  d.stops.forEach((s, i) => assert.ok(p.includes(`A swap makes it: ${getMove(applyDo(d, { type: "swap", move: s.move }, [], T).stops[i].move)!.name}.`), s.move));
});
test("Jugnu knows how long a day in the other place is", () => assert.match(talkPrompt({ day: day(), facts: [], streak: 23, language: "Hindi", at: 0 }), /at home is 15 minutes/));
test("Jugnu never claims a change that didn't happen", () => {
  const d = day(), done = { ...d, stops: d.stops.map((s, i) => (i === 1 ? { ...s, did: [10] } : s)) };
  assert.deepEqual(clean({ say, act: "swap", move: "" }, d), { say: "", do: { type: "none" }, food: [], remember: null });
  assert.equal(clean({ say, act: "skip", muscle: "" }, d).say, ""); assert.equal(clean({ say, act: "minutes", minutes: 0 }, d).say, "");
  assert.equal(clean({ say, act: "swap", move: d.stops[1].move }, done).say, ""); assert.equal(clean({ say, act: "none" }, d).say, say);
});
test("a stop can be called by its name, by Jugnu or by you", () => {
  const d = day(), id = d.stops[2].move, name = getMove(id)!.name;
  assert.deepEqual(clean({ say, act: "swap", move: name }, d).do, { type: "swap", move: id });
  assert.deepEqual(clean({ say, act: "swap", move: "" }, d, [], `${name.toLowerCase()} की जगह कुछ और`).do, { type: "swap", move: id });
});
test("asking for what you already have changes nothing", () => {
  const d = day(); assert.deepEqual(clean({ say, act: "minutes", minutes: 45 }, d), { say, do: { type: "none" }, food: [], remember: null }); assert.deepEqual(clean({ say, act: "place", place: "gym" }, d).do, { type: "none" });
});

test("too long an answer ends after a whole sentence, or at least after a whole word", () => {
  const d = day(), say = (x: string) => clean({ say: x }, d).say, one = "Keep the weight at 7.5 kg today. ", hindi = "आज वज़न 7.5 किलो ही रखिए। ";
  assert.equal(say(one.repeat(9)), one.repeat(9).trim());
  assert.equal(say(one.repeat(30)), one.repeat(12).trim()); // 12 of them fit in 400 letters
  assert.match(say(hindi.repeat(40)), /रखिए।$/); assert.ok(say(hindi.repeat(40)).length <= 400);
  const long = say("strong ".repeat(100)); assert.match(long, /strong…$/); assert.ok(long.length <= 400);
  assert.equal(say(`Yes. ${"strong ".repeat(100)}`).slice(-7), "strong…"); // "Yes." alone would be a strange answer
});
