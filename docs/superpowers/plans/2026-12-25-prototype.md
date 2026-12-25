# Ek Aur prototype: implementation plan

> **For agentic workers:** built inline in one session with superpowers:test-driven-development for everything in `lib/`. Steps use checkboxes.

**Goal:** A polished prototype of the whole loop: welcome, today's trail, talk to Jugnu, a set with rings, finish, forest, Adalat.

**Architecture:** Rules live in small pure files in `lib/` and are tested. One canvas draws the woods behind every screen, and a second one draws Jugnu above them. The app is one client component, so the same code runs in Next.js and in a static preview. Sarvam is called only from `app/api/`.

**Tech stack:** Next.js 16, React 19, TypeScript, Canvas 2D, Web Audio, node:test.

**Spec:** `docs/superpowers/specs/2026-12-25-ek-aur-design.md`, look in `docs/design-language.md`

## Global constraints

- The Sarvam key is read only on the server. `SARVAM_MOCK=1` makes no paid calls.
- No people drawn, no mascot face, no pixel art, no capitals for labels.
- Gold only for "one more" and Jugnu. Berry only for Adalat.
- Everything spoken can also be tapped.
- Health reasons are never stored, replayed or joked about.

## Review focus

1. A person comes back after three weeks: one hearing for all missed days, streak still there.
2. Everything is sore or hurts: a short, gentle trail or a rest day, never an empty screen.
3. The model answers with a move or food that isn't on our lists: it is ignored.
4. No microphone, no key, or no network: typing and sample answers still work.
5. A new person with no history still gets one "one more".

## Task 1: Trail planner

**Files:** `lib/moves.ts`, `lib/foods.ts`, `lib/dates.ts`, `lib/plan.ts`, `tests/plan.test.ts`

**Produces:**
- `MOVES: Move[]`, `getMove(id): Move | undefined`, types `Muscle`, `Place`
- `makeDay({ place, minutes, avoid?, log, today }): Day` where `Day = { place, minutes, avoid, stops: Stop[] }`
- `swapStop(day, i, log, today): Day`, `freshness(log, today): Record<Muscle, number>`, `target(move, log, oneMore)`

- [x] Tests: fits the time; only moves for the place; skips sore muscles; exactly one `oneMore`; one more rep than last time; weight goes up and reps drop at the top of the range; home moves climb to a harder version; swap keeps the muscle; all muscles sore still gives a trail
- [x] Implement, all tests pass, commit

## Task 2: Streak and court

**Files:** `lib/state.ts`, `lib/court.ts`, `tests/court.test.ts`

**Produces:**
- `missedDays({ days, began, log, cases, today }): string[]`, `nextPlanned(days, from): string`, `finish(state, log)`, `settle(state, result)`
- `decide({ rest, helpless }): "dismissed" | "deal"`, `matched(answer, count): number | null`

- [x] Tests: rest days never count as missed; three weeks away is one case and the streak is kept; the day you join is never missed; dismissed and paid keep the streak; only turning the deal down resets it; unsure means dismissed; health is never filed
- [x] Implement, all tests pass, commit

## Task 3: Jugnu's actions

**Files:** `lib/talk.ts`, `tests/talk.test.ts`

**Produces:** `REPLY_SCHEMA`, `talkPrompt(ctx): string`, `clean(raw, day): Reply`, `applyDo(day, act, log, today): Day`

- [x] Tests: unknown moves, muscles and foods are dropped; minutes are kept between 5 and 90; swapping, skipping a muscle, changing time and place change the trail; finished stops are never removed
- [x] Implement, all tests pass, commit

## Task 4: The woods

**Files:** `lib/scene.ts`, `lib/firefly.ts`, `lib/rings.ts`, `app/globals.css`, `app/fonts.css`

- [x] Trail, hills, trees, moon; walking; diving into a stop; river, planks; Jugnu flying, listening, talking
- [x] Looked at on 390×844 and 1280×800

## Task 5: Screens

**Files:** `components/App.tsx`, `Welcome.tsx`, `Trail.tsx`, `Walk.tsx`, `Talk.tsx`, `Court.tsx`, `Forest.tsx`, `ui.tsx`

- [x] Every flow in the spec can be tapped through with sample answers

## Task 6: Sarvam and languages

**Files:** `lib/langs.ts`, `lib/i18n/*.json`, `lib/sarvam.ts`, `lib/desk.ts`, `lib/guard.ts`, `app/api/talk`, `app/api/court`, `app/api/say`, `scripts/words.mjs`, `scripts/voices.mjs`

- [x] 23 languages load; live talk and court tried once each; limits hold

## Task 7: Check and share

- [x] Script walks every flow at 360×640, 390×844 and 1280×800 with no errors; pushed to `main`; private preview page
