import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync, readdirSync } from "node:fs";
import { FOODS } from "../lib/foods.ts"; import { LANGS } from "../lib/langs.ts"; import { MOVES } from "../lib/moves.ts"; import { curl, dateOf, dayLetters, digits, holes, listed, longWord, pieces, ownScript, together } from "../lib/scripts.ts";

const dir = new URL("../lib/i18n/", import.meta.url), read = (two: string): Record<string, string> => JSON.parse(readFileSync(new URL(`${two}.json`, dir), "utf8")), en = read("en");
const all = { ...en, ...Object.fromEntries(MOVES.flatMap(m => [[`m_${m.id}`, m.name], [`c_${m.id}`, m.cue]])), ...Object.fromEntries(FOODS.map(f => [`f_${f.id}`, f.name])) };
const others = LANGS.map(l => l.code.split("-")[0]).filter(x => x !== "en");
/** Some languages change the end of a name: "talk to the firefly" is one word in Malayalam. Then the line holds the name itself. */
const named = (l: string, v: string) => v.replace(new RegExp(LANGS.find(x => x.code.startsWith(`${l}-`))!.jugnu.slice(0, -1) + "[^\\s,.]*"), "{jugnu}");

test("the script check knows its letters", () => {
  assert.ok(ownScript("hi", "सेट {a}/{b}")); assert.ok(ownScript("bn", "শেষ।")); assert.ok(ownScript("ur", "ایک اور!")); assert.ok(!ownScript("hi", "Gym में")); assert.ok(!ownScript("mni", "ꯊꯦꯡక్యూ")); assert.equal(holes("{b} of {a}"), "{a},{b}"); assert.equal(holes("{तपाईं} आराम"), "{तपाईं}", "a brace round an ordinary word is a mistake"); assert.notEqual(holes("a} b"), ""); assert.notEqual(holes("{a b"), "");
});
test("numbers always look the same", () => assert.equal(digits("টানা ২৩টা, २० स्क्वाट, ۵ منٹ, ᱕ ᱢᱤᱱᱤᱴ, 7"), "টানা 23টা, 20 स्क्वाट, 5 منٹ, 5 ᱢᱤᱱᱤᱴ, 7"));
test("every language has its file, and only words we use", () => { assert.deepEqual(readdirSync(dir).sort(), ["en", ...others].map(x => `${x}.json`).sort()); for (const l of others) for (const k of Object.keys(read(l))) assert.ok(k in all, `${l} ${k}`); });
test("every line is in its own script and keeps its numbers and names", () => {
  for (const l of others) for (const [k, v] of Object.entries(read(l))) { assert.ok(v.trim(), `${l} ${k} is empty`); assert.ok(ownScript(l, v), `${l} ${k}: ${v}`); assert.equal(holes(named(l, v)), holes(all[k]), `${l} ${k}: ${v}`); assert.ok(!/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/.test(v), `${l} ${k} mixes digits: ${v}`); }
});
test("every line exists in every language", () => { const gaps = others.map(l => { const d = read(l), n = Object.keys(all).filter(k => !d[k]); return n.length ? `${l} ${n.length} (${n.slice(0, 4)})` : ""; }).filter(Boolean); assert.deepEqual(gaps, []); });
test("a language keeps to one full stop, one comma and one question mark", () => {
  for (const l of others) {
    const lines = Object.entries(read(l));
    for (const mark of [/[।᱾꯫۔]|(?<![\d.])\.(?![\d.])/g, /[,،]/g, /[?؟]/g]) { const used = new Map<string, string[]>(); for (const [k, v] of lines) for (const c of v.match(mark) ?? []) used.set(c, [...(used.get(c) ?? []), k]); assert.equal(used.size, 1, `${l}: ${[...used].map(([c, k]) => `${c} ${k.length}x, ${k.slice(-4)}`).join(" / ")}`); }
    assert.deepEqual(lines.filter(([, v]) => /[।᱾꯫۔.,،?؟!]{2}|\s[।᱾꯫۔.,،?؟!]|^\s|\s$|\s\s/.test(v)).map(([k, v]) => `${l} ${k}: ${v}`), []);
  }
});
test("a sentence ends as one, a label doesn't", () => { const over = /[।᱾꯫۔.!?؟]$/; assert.deepEqual(others.flatMap(l => Object.entries(read(l)).filter(([k, v]) => over.test(v) !== over.test(all[k])).map(([k, v]) => `${l} ${k}: ${v}`)), []); });
test("an ending is never cut off from its word", () => {
  // "with Jugnu" and "on Monday" are written as one word in these languages
  const ends: Record<string, string> = { ta: "உடன்|யுடன்|க்கு\\S*|இடம்", te: "తో|కి|కు|న|లో", ml: "യോട്|യോടോ|ലേക്ക്|ൽ|ന്", kn: "ಗೆ|ರಂದು|ನಲ್ಲಿ|ದಲ್ಲಿ", mr: "शी|ला|ने", ne: "ले|सँग|लाई", as: "ত|ৰ|ক|লৈ|ে", bn: "র|তে|কে", od: "ରେ|କୁ|ର", mni: "ꯒ|ꯅ|ꯗ|ꯕꯨ", brx: "आ|खौ|आव|जों|नि" };
  // a hyphen is fine after a foreign name or a number, but not after the firefly's own name
  assert.deepEqual(Object.entries(ends).flatMap(([l, end]) => Object.entries(read(l)).filter(([, v]) => new RegExp(`(\\} |\\{jugnu\\}-)(${end})(?=\\s|$)`).test(v)).map(([k, v]) => `${l} ${k}: ${v}`)), []);
});
test("one more is always said in the same words: on the trail, in gold and out loud", () => {
  for (const l of LANGS) { const two = l.code.split("-")[0], d = read(two); if (two === "en") continue; assert.equal(d.v_one_more, l.more, two); assert.equal(d.one_more, l.more.replace("!", ""), two); }
});
test("the seven days have seven different names", () => { for (const l of ["en", ...others]) { const d = read(l), w = [0, 1, 2, 3, 4, 5, 6].map(i => d[`wd${i}`]); assert.equal(new Set(w).size, 7, `${l}: ${w}`); } });

test("the days are short in your own letters, not in English ones", () => {
  const week = (l: string) => dayLetters([1, 2, 3, 4, 5, 6, 0].map(i => read(l)[`wd${i}`])).join(" ");
  assert.equal(week("en"), "M T W T F S S"); assert.equal(week("hi"), "सो मं बु गु शु श र"); assert.equal(week("pa"), "ਸੋ ਮੰ ਬੁੱ ਵੀ ਸ਼ੁੱ ਸ਼ ਐ"); assert.equal(week("ur"), "پ م ب ج ج ہ ا"); assert.equal(week("ml"), "തി ചൊ ബു വ്യാ വെ ശ ഞാ"); assert.equal(week("ks").split(" ").length, 7);
  for (const l of others) { const w = week(l).split(" "); assert.ok(w.every(x => ownScript(l, x) && [...x].length < 6), `${l}: ${w}`); assert.ok(w.every(x => w.filter(y => y === x).length < 3), `${l} has three days that look the same: ${w}`); }
});
test("a list uses the comma of its language, and leaves out what isn't there", () => {
  assert.equal(listed("ur-IN", "پیر", "28 دسمبر"), "پیر، 28 دسمبر"); assert.equal(listed("hi-IN", "सोमवार", "28 दिसंबर"), "सोमवार, 28 दिसंबर"); assert.equal(listed("en-IN", "3 sets", false, undefined, "", "9 times"), "3 sets, 9 times");
  for (const l of LANGS) { const own = Object.values(read(l.code.split("-")[0])).join(" ").match(/[,،]/)?.[0]; assert.equal(listed(l.code, "a", "b"), `a${own} b`, l.en); }
});
test("a date is written the same way on every phone, with the month's own name", () => {
  const on = (l: string, k: string, today?: string) => dateOf((key, v) => read(l)[key].replace(/\{(\w+)\}/g, (_, x) => String(v?.[x])), k, today).replaceAll("\u00a0", " ");
  assert.equal(on("en", "2026-12-08"), "8 December"); assert.equal(on("en", "2025-05-08", "2026-12-26"), "8 May 2025"); assert.equal(on("en", "2026-05-08", "2026-12-26"), "8 May");
  assert.equal(on("pa", "2026-12-28"), "28 ਦਸੰਬਰ"); assert.equal(on("ml", "2026-12-28"), "ഡിസംബർ 28"); assert.equal(on("sat", "2025-01-02", "2026-01-01"), "2 ᱡᱟᱱᱩᱣᱟᱨᱤ 2025");
  for (const l of ["en", ...others]) assert.equal(new Set(Array.from({ length: 12 }, (_, i) => on(l, `2026-${String(i + 1).padStart(2, "0")}-05`))).size, 12, l);
});

test("every script gets our own letters: files of one font family must name the same weights, or the browser uses only some of them", () => {
  const faces = [...readFileSync(new URL("../app/fonts.css", import.meta.url), "utf8").matchAll(/font-family:"([^"]+)";font-weight:([\d ]+);/g)].map(m => [m[1], m[2]]); assert.ok(faces.length > 12);
  for (const family of new Set(faces.map(f => f[0]))) assert.equal(new Set(faces.filter(f => f[0] === family).map(f => f[1])).size, 1, family);
});
/** The faces of one family, and which letters each one is for. */
const faces = (family: string) => [...readFileSync(new URL("../app/fonts.css", import.meta.url), "utf8").matchAll(/font-family:"([^"]+)";[^}]*url\(([^)]+)\)[^}]*unicode-range:([^}]+)\}/g)].filter(m => m[1] === family).map(m => ({ file: m[2], has: (c: number) => m[3].split(",").some(r => { const [a, b = a] = r.trim().slice(2).split("-").map(x => parseInt(x, 16)); return c >= a && c <= b; }) }));
test("the list of languages needs only its own tiny letters, not every script", () => {
  for (const l of LANGS) for (const ch of l.name) { const c = ch.codePointAt(0)!; if (c > 0x7f) assert.equal(faces("Names").filter(f => f.has(c)).length, 1, `${l.en}: ${ch}`); }
  const small = [...new Set(faces("Names").map(f => f.file))].reduce((n, f) => n + readFileSync(new URL(f.replace("./", "../app/"), import.meta.url)).length, 0); assert.ok(small > 0 && small < 80_000, `${small} bytes`);
});
test("a number stays with its unit, and a sentence can still break anywhere", () => {
  for (const l of LANGS) for (const k of ["minutes", "kg", "sets"]) { const w = read(l.code.split("-")[0])[k]; assert.match(together(w), /^\{n\}\u00a0\S+$/, `${l.en}: ${k}`); }
  for (const s of ["Next: {move}", "Set {a} of {b}", "{n} in a row", "I only have 20 minutes", "One for every workout"]) assert.equal(together(s), s);
});
test("a letter or a sentence mark belongs to one file, so nobody downloads two scripts", () => { for (const c of [0x964, 0x965, ..."हिবাதతગಕമਪଓᱥꯃ"].map(x => (typeof x === "string" ? x.codePointAt(0)! : x))) assert.equal(faces("Anek").filter(f => f.has(c)).length, 1, `U+${c.toString(16)}`); });

test("quotes and apostrophes look like print, in every language", () => {
  assert.equal(curl("that's 23 workouts, isn't it"), "that’s 23 workouts, isn’t it"); assert.equal(curl("ਰਾਹ 'ਤੇ ਵਾਪਸ"), "ਰਾਹ ’ਤੇ ਵਾਪਸ"); assert.equal(curl("बरखा भ' रहल"), "बरखा भ’ रहल");
  assert.equal(curl(`Say 'I'm tired' or "one more"`), "Say ‘I’m tired’ or “one more”"); assert.equal(curl("already ‘fine’ and “good”"), "already ‘fine’ and “good”");
});
test("an answer with one very long word gets smaller letters, so the word stays in one piece", () => {
  assert.equal(longWord("Your shoulders can rest today."), false); assert.equal(longWord("आज कंधों को आराम देते हैं।"), false);
  assert.equal(longWord("வறுத்த கொண்டைக்கடலையுடன் தயிர்"), true); assert.equal(longWord("വ്യായാമത്തിനുശേഷമുള്ള ഭക്ഷണം"), true);
});
test("a line of short facts breaks after a comma, never inside a fact", () => {
  assert.deepEqual(pieces("बिना किसी उपकरण के, लगभग 15 मिनट"), ["बिना किसी उपकरण के,", "लगभग 15 मिनट"]); assert.deepEqual(pieces("کوئی سامان نہیں، تقریباً 15 منٹ"), ["کوئی سامان نہیں،", "تقریباً 15 منٹ"]); assert.deepEqual(pieces("No comma here"), ["No comma here"]);
});
