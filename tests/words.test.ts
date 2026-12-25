import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync, readdirSync } from "node:fs";
import { FOODS } from "../lib/foods.ts"; import { LANGS } from "../lib/langs.ts"; import { MOVES } from "../lib/moves.ts"; import { digits, holes, ownScript, plainDate } from "../lib/scripts.ts";

const dir = new URL("../lib/i18n/", import.meta.url), read = (two: string): Record<string, string> => JSON.parse(readFileSync(new URL(`${two}.json`, dir), "utf8")), en = read("en");
const all = { ...en, ...Object.fromEntries(MOVES.flatMap(m => [[`m_${m.id}`, m.name], [`c_${m.id}`, m.cue]])), ...Object.fromEntries(FOODS.map(f => [`f_${f.id}`, f.name])) };
const others = LANGS.map(l => l.code.split("-")[0]).filter(x => x !== "en");

test("the script check knows its letters", () => {
  assert.ok(ownScript("hi", "सेट {a}/{b}")); assert.ok(ownScript("bn", "শেষ।")); assert.ok(ownScript("ur", "ایک اور!")); assert.ok(!ownScript("hi", "Gym में")); assert.ok(!ownScript("mni", "ꯊꯦꯡక్యూ")); assert.equal(holes("{b} of {a}"), "{a},{b}"); assert.equal(holes("{तपाईं} आराम"), "{तपाईं}", "a brace round an ordinary word is a mistake"); assert.notEqual(holes("a} b"), ""); assert.notEqual(holes("{a b"), "");
});
test("numbers always look the same", () => assert.equal(digits("টানা ২৩টা, २० स्क्वाट, ۵ منٹ, ᱕ ᱢᱤᱱᱤᱴ, 7"), "টানা 23টা, 20 स्क्वाट, 5 منٹ, 5 ᱢᱤᱱᱤᱴ, 7"));
test("every language has its file, and only words we use", () => { assert.deepEqual(readdirSync(dir).sort(), ["en", ...others].map(x => `${x}.json`).sort()); for (const l of others) for (const k of Object.keys(read(l))) assert.ok(k in all, `${l} ${k}`); });
test("every line is in its own script and keeps its numbers and names", () => {
  for (const l of others) for (const [k, v] of Object.entries(read(l))) { assert.ok(v.trim(), `${l} ${k} is empty`); assert.ok(ownScript(l, v), `${l} ${k}: ${v}`); assert.equal(holes(v), holes(all[k]), `${l} ${k}: ${v}`); assert.ok(!/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/.test(v), `${l} ${k} mixes digits: ${v}`); }
});
test("every line exists in every language", () => { const gaps = others.map(l => { const d = read(l), n = Object.keys(all).filter(k => !d[k]); return n.length ? `${l} ${n.length} (${n.slice(0, 4)})` : ""; }).filter(Boolean); assert.deepEqual(gaps, []); });
test("the seven days have seven different names", () => { for (const l of ["en", ...others]) { const d = read(l), w = [0, 1, 2, 3, 4, 5, 6].map(i => d[`wd${i}`]); assert.equal(new Set(w).size, 7, `${l}: ${w}`); } });

test("a date falls back to numbers when the phone doesn't know the month's name", () => {
  const d = new Date(2026, 11, 8);
  assert.equal(plainDate("M12 8", d, "pa-IN"), "8/12");
  assert.equal(plainDate("8 December", d, "sat-IN"), "8/12");
  assert.equal(plainDate("8 ਦਸੰਬਰ", d, "pa-IN"), "8 ਦਸੰਬਰ");
  assert.equal(plainDate("8 December", d, "en-IN"), "8 December");
  assert.equal(plainDate("2026 M12 8", d, "sat-IN", true), "8/12/2026", "and it keeps the year of an old workout");
});

test("every script gets our own letters: files of one font family must name the same weights, or the browser uses only some of them", () => {
  const faces = [...readFileSync(new URL("../app/fonts.css", import.meta.url), "utf8").matchAll(/font-family:"([^"]+)";font-weight:([\d ]+);/g)].map(m => [m[1], m[2]]); assert.ok(faces.length > 12);
  for (const family of new Set(faces.map(f => f[0]))) assert.equal(new Set(faces.filter(f => f[0] === family).map(f => f[1])).size, 1, family);
});
