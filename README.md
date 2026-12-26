# Ek Aur

**A gym buddy that speaks your language, and stands up for your streak.**

*Ek aur* means "one more". One more rep when you can. One more chance when you can't.

Built for the Sarvam Year-End Hackathon, Hit the Gym track.

![Six screens: today's trail, talking to Jugnu, a set drawn as tree rings, the hearing in Adalat, the bridge over the river, and the forest of past workouts](docs/images/screens.webp)

## Why

You have 23 workouts in a row. Then you get a fever, or the last bus leaves without you, and the app shows a big zero. That hurts, even though you couldn't have done anything about it.

Ek Aur doesn't let that happen. **Your streak can't break until you've been heard.**

## How it works

**A normal day.** Your workout is a trail through the woods, made new for today from your time, your place, your last sessions and which muscles have rested. One stop is gold: there you do one more than last time. A small firefly called Jugnu counts with you, and every rep draws a ring, like in a tree.

**You just talk.** Tell Jugnu "my shoulder feels tired" or "I only have 20 minutes" and the trail changes. Ask what to eat. Argue with it. Anything you can say, you can also tap or type.

**A day you missed.** The trail is washed out by a river, and you have a hearing in Adalat. You explain out loud. The other side plays your old excuse back, in your own voice. Jugnu defends you with your record. Then the judge decides:

| What happened | Result |
|---|---|
| You couldn't help it, or it isn't clear | Case dismissed. The streak stays |
| You could have gone | 20 squats. Each one lays a plank of a bridge over the river, and the streak stays |
| You turn the deal down | Only now does the streak go back to 0 |

Pain, illness and exhaustion always win, and the app never stores them.

**Your forest.** Every workout grows a tree. Turn around on the trail and walk back through all of them: pines for the gym, round trees for home. Tap one to see that day again, one ring for every set.

**No signal in the basement gym?** The app opens and runs the whole workout without internet. Only a real talk with Jugnu needs it.

**Two tracks, one streak.** At a gym: machines and weights, about 45 minutes. At home: no equipment, about 15 minutes. You choose your days, and rest days never count against you.

## What Sarvam does

| Job | Product | Where in the code |
|---|---|---|
| Hears you in any of 23 languages, or a mix of them | Saaras v4 | `lib/sarvam.ts` |
| Talks as Jugnu, changes the trail, writes the court scene | Sarvam 105B | `lib/talk.ts`, `lib/court.ts` |
| Weighs your reason: do you need rest, was it out of your hands, have you said it before | Sarvam Prism | `lib/court.ts` |
| Gives Jugnu, the other side and the judge a voice each | Bulbul v4 Flash | `lib/langs.ts`, `lib/lines.ts` |
| Carries the answers into 12 more languages | Sarvam Translate | `lib/sarvam.ts` |

**The model talks, our rules choose.** Exercises and food come only from lists in this repo. Prism answers with numbers, and a few lines of tested code turn them into the verdict. If the numbers aren't clear, you win.

## Languages

All 22 official Indian languages and English, each in its own script, with its own days and months. Urdu and Kashmiri run from right to left, and so does the whole picture.

![The same app in Tamil, Bengali, Santali, Urdu, Telugu and Manipuri](docs/images/languages.webp)

- **Jugnu speaks and listens:** Hindi, English, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia
- **Jugnu listens and answers in writing:** Assamese, Urdu, Nepali, Maithili, Konkani, Dogri, Sanskrit, Sindhi, Kashmiri, Bodo, Santali, Manipuri

The words on the screens were translated with Sarvam 105B, then read and corrected by us line by line. Native speakers haven't checked them yet. If something reads wrong in your language, please open an issue. The words are in `lib/i18n`.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/null-voyager/ek-aur.git
```

```bash
cd ek-aur && npm install && cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:3000. It works straight away with sample answers and spends no credits. Browsers allow the microphone only on `localhost` or `https`.

To see everything in a minute, tap **Show me day 24** on the first screen, then **Miss a day**.

**To talk to it for real,** get a key from [Sarvam](https://indus.sarvam.ai/key-management), put it in `.env.local` as `SARVAM_API_KEY`, and set `SARVAM_MOCK=0`. One talk costs about ₹0.3 and one hearing about ₹0.6. `DAILY_LIMIT` and `DAILY_LINES` in the same file stop it from spending more than you want.

| Command | What it does |
|---|---|
| `npm test` | Checks the rules: planning, streak, court, talking, words |
| `npm run build` | Builds the app |
| `npm run preview` | Makes a copy in `.preview` that needs no server and no key |
| `npm run words`, `npm run voices` | Show which translations or recordings are missing and what they would cost. They pay only with `-- --pay` |

## What stays private

Your workouts, your excuses, their recordings and what Jugnu remembers stay in your browser. There are no accounts. What you say goes to Sarvam to be understood, together with what's needed for the answer, such as today's trail or your last few excuses. The Sarvam key stays on the server.

## Not there yet

- Jugnu counts at a steady pace and you follow. It doesn't watch you.
- If you clear your browser, the streak is gone.
- We tested it in phone-sized windows of Chrome and of Safari's engine, not on real phones yet. It is built for iOS 16.0, Chrome 108 and anything newer.
- It isn't medical advice. If something hurts, stop and see a doctor.

## Thanks

- [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) explains openly how it plans a workout, and we follow the same idea. None of its text, art or code is used, and we have no connection with it.
- The colours start from [Everforest](https://github.com/sainnhe/everforest).
- The fonts are Figtree, Anek and Noto, under the [SIL Open Font License](app/fonts/OFL.txt).

How we work is in [AGENTS.md](AGENTS.md), the design in [docs](docs/superpowers/specs/2026-12-25-ek-aur-design.md), and the look in [the design language](docs/design-language.md).
