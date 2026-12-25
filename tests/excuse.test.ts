import test from "node:test"; import assert from "node:assert/strict";
import { replyLang, VOICES, REST_LINES } from "../lib/langs.ts";
import { matched, decide } from "../lib/verdict.ts";
import { fileExcuse, fresh, topExcuse, MAX_EXCUSES } from "../lib/state.ts";
import { makeGuard } from "../lib/guard.ts";
import { wrap } from "../lib/wrap.ts";

test("Gullu answers in the language that was spoken", () => { assert.equal(replyLang("ta-IN", "hi"), "ta-IN"); assert.equal(replyLang("en-IN", "hi"), "en-IN"); });
test("falls back to the app language when the spoken one has no voice", () => { assert.equal(replyLang("sat-IN", "en"), "en-IN"); assert.equal(replyLang(undefined, "hi"), "hi-IN"); });
test("every voice also has a rest-day message", () => { for (const k of Object.keys(VOICES)) assert.ok(REST_LINES[k as keyof typeof VOICES]?.length > 20, k); });

test("finds which old excuse was reused", () => assert.equal(matched({ choice: "e1", confidence: 0.9 }, 2), 1));
test("a new or unsure match is not a repeat", () => { assert.equal(matched({ choice: "new", confidence: 0.9 }, 2), null);
  assert.equal(matched({ choice: "e0", confidence: 0.3 }, 2), null); assert.equal(matched({ choice: "e7", confidence: 0.9 }, 2), null); assert.equal(matched(undefined, 0), null); });
test("pain beats a repeated excuse", () => assert.equal(decide(0.9, 0), "rest"));

const E = (text: string, match: number | null = null) => ({ text, match, day: "2026-12-26", verdict: "sentence" as const });
test("a reused excuse adds to its count instead of making a new entry", () => {
  let s = fileExcuse(fresh("2026-12-26"), { ...E("rain"), audio: "first" }); s = fileExcuse(s, E("netflix")); s = fileExcuse(s, { ...E("it rained", 0), audio: "second" });
  assert.deepEqual(s.excuses.map(e => [e.text, e.uses]), [["rain", 2], ["netflix", 1]]);
  assert.equal(s.excuses[0].audio, "first"); assert.equal(topExcuse(s)?.text, "rain"); });
test("health reasons are never filed", () => assert.equal(fileExcuse(fresh("2026-12-26"), { ...E("fever"), verdict: "rest" }).excuses.length, 0));
test("the case file drops its oldest entry when full", () => { let s = fresh("2026-12-26"); for (let i = 0; i <= MAX_EXCUSES; i++) s = fileExcuse(s, E("x" + i));
  assert.equal(s.excuses.length, MAX_EXCUSES); assert.equal(s.excuses[0].text, "x1"); });

test("one person can't use up the day's credits", () => { const g = makeGuard(2, 10); assert.deepEqual([g("a", "d1"), g("a", "d1"), g("a", "d1"), g("b", "d1")], [true, true, false, true]); });
test("the daily limit covers everyone and resets the next day", () => { const g = makeGuard(5, 2); assert.deepEqual([g("a", "d1"), g("b", "d1"), g("c", "d1"), g("c", "d2")], [true, true, false, true]); });

const w = (s: string) => s.length;
test("wraps card text", () => assert.deepEqual(wrap(w, "aaa bbb ccc", 7, 3), ["aaa bbb", "ccc"]));
test("shortens card text that doesn't fit", () => assert.deepEqual(wrap(w, "aaa bbb ccc ddd", 7, 1), ["aaa bb…"]));
test("breaks a word longer than the line", () => assert.deepEqual(wrap(w, "abcdefghij", 5, 3), ["abcde", "fghij"]));
