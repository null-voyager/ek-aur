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

- [x] "Done" at the last rep writes the set down twice
- [x] "Thank you" tapped twice in court writes two cases
- [x] A rest day that becomes a training day shows "0 minutes" and no trail
- [x] A training day added in settings is held against you for the past
- [x] An old tab writes over newer data
- [x] Midnight in the middle of a workout ends the workout
- [x] The coach talks over Jugnu and into the microphone
- [x] The microphone tapped twice records, and pays, twice
- [x] The screen falls asleep after switching apps
- [x] "Undo" on a rest day leaves a trail behind
- [x] Everything done but not finished: "Keep going" adds a set
- [x] "Not today" on a day off opens a court case
- [x] A swap can use a muscle that is sore
- [x] The same exercise can stand on a trail twice
- [x] Many sore muscles and little time give an empty trail
- [x] Half of a deal done at midnight is not written down
- [x] The forest stops growing at 400 trees
- [x] Damaged data leaves an empty screen forever

## Task 2: trees and the forest

- [x] `lib/trees.ts`: `stand(c, kind, look, tone, x, y, h, sway, alpha)`, drawn once and kept in three sizes
- [x] The side trees and the new tree use it on every screen
- [x] `lib/grove.ts` with tests: `treeOf(log)`, `ringsOf(log)`, `summary(log)`
- [x] The forest page: pull to walk, tap a tree, keys, wheel, Jugnu leads
- [x] The workout sheet: rings, sets, weights

## Task 3: pages

- [x] Settings, Your cases, Growing back on rest days and in "Change today"
- [x] `error.tsx`, `global-error.tsx`, `not-found.tsx`

## Task 4: polish

- [x] Five seconds to get into position, and a tap to start at once
- [x] Sound choice is remembered
- [x] The new tree stands beside the trail, not on it
- [x] The first time, Jugnu tells you what it's for
- [x] Every screen looked at on small and big phones, a tablet and a laptop

## Task 5: no internet, less battery

- [x] The app opens and works offline
- [x] The woods draw fewer pictures when nothing moves

## Task 6: words, tests, docs

- [x] New words in 22 languages, one batch
- [x] Walk-throughs of every flow, layout check for every screen, language and size
- [x] The whole app in Safari's engine (WebKit) as well as in Chrome: upright, on its side, right to left, and speaking into the microphone
- [x] A strict check on every screen in every language: no cut words, no words on top of each other, no button out of reach
- [x] README, design language, preview, review doc

## Task 7: found while testing

Every one of these was seen in the running app first, then fixed, and kept away by a test or a check.

- [x] A double tap pressed the button that had just appeared. It skipped rests and finished all 20 squats at once
- [x] When the court's scene couldn't be written, the judge talked about rain, whatever the reason was
- [x] An example tapped while the microphone listened gave two answers, and cost twice
- [x] The coach's first line was sometimes played much later, on top of the next one
- [x] After erasing the sample, everything you did next was gone when you closed the app
- [x] On a rest day Jugnu made a trail for tired shoulders, and named the wrong next day
- [x] A swap could bring another exercise than the one Jugnu had named
- [x] "One more" could grow for ever
- [x] A slow server could keep the app waiting for ever
- [x] Ten scripts were drawn with the phone's own letters, and the first screen loaded 1.3 MB of ours
- [x] Small grey words were hard to read over the woods
- [x] With the keyboard open on a small phone, the answer was hidden
- [x] With the phone on its side, "Go" was out of sight
- [x] A very long answer ended in the middle of a word
- [x] An English quote in an Urdu app had its marks on the wrong side
- [x] Seventeen text sizes. Now there are seven, and a test keeps it that way
- [x] Wrong foods, body parts and tips in many languages, a few of them unsafe to follow. Every line was read again by hand
- [x] Thirteen languages showed English day letters and dates like 28/12, because browsers don't know them
- [x] The moon fell through the heading, and Jugnu sat on the name of a stop
- [x] Ninety trees looked like twenty-three
- [x] With the phone on its side, names ran into each other and the last stop hid under the button
- [x] With a loud voice, the ring of the microphone ran over the words under it. The quiet test microphone never showed that, a real voice did
- [x] On a small phone in Tamil and Malayalam, "Show me day 24" had its heading on top of the trail. Now the trail always begins below the words
- [x] In a low window, like a laptop with everything set larger, the first stop slipped under the Start button
- [x] 30 messages had never been on a checked screen, like "Tap again to finish" or "I couldn't hear that". Now each one was seen in every language
- [x] On small phones a long exercise tip ran under the Go button. Checked with all 41 exercises in all 23 languages
- [x] "45 minutes" could break after the 45
- [x] A very long word ran off the screen, in Jugnu's answers, in the court and in what he remembers, where the way to delete it went with it
- [x] Tamil's "You crossed the river" was wider than an iPhone. Now the widest word of every heading is measured against every phone
- [x] In the court, a heading of two lines lay on the light trail and was hard to read. Now every single letter is measured against what is behind it
- [x] On a phone set to Urdu, Nepali, Odia or ten other languages the app opened in the right language, but its button was out of sight further down the list
- [x] For one frame, Urdu was drawn from left to right
- [x] Urdu and Kashmiri words sat 7 px too high in every button. Now the real ink of every button is measured in 23 languages
- [x] Kashmiri "Done" said "I went"
- [x] The moon above the first pages was cut off on large screens. It is whole on every screen now, and stops growing before it reaches the words
- [x] One line of code, and one of Next's own, could not be read by iPhones before iOS 16.4, which stops the whole app. It is now built for iOS 16.0 and Chrome 108, a test guards our part, and all of it was walked through with 97 newer features taken away
