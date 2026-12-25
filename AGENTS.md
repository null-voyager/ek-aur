# Ek Aur: how we work here

A gym app for India. Fitbod's way of planning a workout, shown as a trail you follow, run by talking to a buddy called Jugnu in any of the 22 official Indian languages. When you can't train, the streak gets a hearing in Adalat before it breaks.

## Read these first

1. `docs/superpowers/specs/2026-12-25-ek-aur-design.md`: the story, the principles and the rules
2. `docs/design-language.md`: how everything looks, moves and speaks
3. `docs/superpowers/plans/`: what is being built now, with checkboxes

## The way of working: Superpowers

Use the Superpowers skills. If the plugin isn't loaded, follow the same steps by hand.

1. **Idea first** (`brainstorming`). A new feature gets a short talk with the owner, then a doc in `docs/superpowers/specs/`.
2. **Then a plan** (`writing-plans`) in `docs/superpowers/plans/`, in small tasks with checkboxes.
3. **Tests first** (`test-driven-development`) for everything in `lib/`. Write the test, watch it fail, then write the code.
4. **Find the cause before fixing** (`systematic-debugging`).
5. **Check before saying it's done** (`verification-before-completion`): run the tests and the build, and look at the screens.

The owner likes quick rounds. Show a rough version early, then improve it together.

## Rules that don't bend

- Nothing breaks a streak before the person has been heard. If the judge isn't sure, they win.
- Pain, illness, injury and exhaustion always win, and are never stored, replayed or joked about.
- Tease the excuse, never the person. Nothing about weight, looks, religion or caste.
- Exercises and food come only from the lists in `lib/moves.ts` and `lib/foods.ts`. The model talks, our rules choose.
- Exactly one "one more" a day. Gold belongs to it and to Jugnu, and to nothing else.
- Everything you can say can also be tapped.
- No drawn people, no mascot faces, no pixel art, no confetti.
- Simple words, for people of any age. Every new line of text needs all the languages.

## Sarvam credits are real money

- The key lives on the server only. Never commit it, log it or send it to the browser.
- Tests and local work use `SARVAM_MOCK=1` and cost nothing.
- Never pay twice for the same voice line or translation. Save it in the repo.

## Commands

    npm run dev      the app, on sample answers unless a key is set
    npm test         the rules
    npm run build    must pass before pushing
    npm run preview  the app as plain files in .preview, with no server and no key

Push to `main`. No pull requests unless asked.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
