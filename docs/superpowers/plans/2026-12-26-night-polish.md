# The night of polish: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A forest worth coming back to, the pages that were missing, no known bugs, and every screen checked in every language.

**Architecture:** `lib/trees.ts` draws trees once and keeps them as small pictures. `lib/scene.ts` stays the one picture behind every screen and learns to show your own trees. Rules stay in `lib/` with tests. Pages stay thin.

**Tech stack:** Next.js 16, React 19, Canvas 2D, `node --test`. No new packages in the app.

**Spec:** `docs/superpowers/specs/2026-12-26-night-polish-design.md`

## Global constraints

- Tests first for everything in `lib/`. `npm test` and `npm run build` pass before every push.
- Local work costs nothing: `SARVAM_MOCK=1`. One paid batch for the new words, and nothing twice.
- The key never leaves the server. Health is never stored.

## Review focus

1. A phone that was locked, or an old tab that comes back: nothing you did may be lost.
2. Tapping twice, fast: nothing may happen twice.
3. Changing your training days: the past stays as it was.
4. Many sore muscles and little time: there is always something to do.
5. No internet: the app opens and a whole workout works.

## Task 1: the bugs, each one proven first

- [ ] "Done" at the last rep writes the set down twice
- [ ] "Thank you" tapped twice in court writes two cases
- [ ] A rest day that becomes a training day shows "0 minutes" and no trail
- [ ] A training day added in settings is held against you for the past
- [ ] An old tab writes over newer data
- [ ] Midnight in the middle of a workout ends the workout
- [ ] The coach talks over Jugnu and into the microphone
- [ ] The microphone tapped twice records, and pays, twice
- [ ] The screen falls asleep after switching apps
- [ ] "Undo" on a rest day leaves a trail behind
- [ ] Everything done but not finished: "Keep going" adds a set
- [ ] "Not today" on a day off opens a court case
- [ ] A swap can use a muscle that is sore
- [ ] The same exercise can stand on a trail twice
- [ ] Many sore muscles and little time give an empty trail
- [ ] Half of a deal done at midnight is not written down
- [ ] The forest stops growing at 400 trees
- [ ] Damaged data leaves an empty screen forever

## Task 2: trees and the forest

- [ ] `lib/trees.ts`: `stand(c, kind, look, tone, x, y, h, sway, alpha)`, drawn once and kept in three sizes
- [ ] The side trees and the new tree use it on every screen
- [ ] `lib/grove.ts` with tests: `treeOf(log)`, `ringsOf(log)`, `summary(log)`
- [ ] The forest page: pull to walk, tap a tree, keys, wheel, Jugnu leads
- [ ] The workout sheet: rings, sets, weights

## Task 3: pages

- [ ] Settings, Your cases, Growing back on rest days and in "Change today"
- [ ] `error.tsx`, `global-error.tsx`, `not-found.tsx`

## Task 4: polish

- [ ] Five seconds to get into position, and a tap to start at once
- [ ] Sound choice is remembered
- [ ] The new tree stands beside the trail, not on it
- [ ] The first time, Jugnu tells you what it's for
- [ ] Every screen looked at on small and big phones, a tablet and a laptop

## Task 5: no internet, less battery

- [ ] The app opens and works offline
- [ ] The woods draw fewer pictures when nothing moves

## Task 6: words, tests, docs

- [ ] New words in 22 languages, one batch
- [ ] Walk-throughs of every flow, layout check for every screen, language and size
- [ ] README, design language, preview, review doc
