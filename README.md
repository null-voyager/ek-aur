# Ek Aur

**One more rep. One more day.**

Bite-sized gym lessons for people who quit by day 3. Learn one thing, do a few reps, keep your streak. Miss a day and Gullu the rhino calls to ask where you were: **talk your way out of it, in your own language, or do ten squats.**

Built for the Sarvam Year-End Hackathon, Hit the Gym track.

## How it uses Sarvam
| Step | Product |
|---|---|
| Hears your excuse in any supported language or mix | Saaras v4 (`saaras:v4`) |
| Decides: do you need rest, is it a fair reason, have you used it before? | Sarvam Prism (`sarvam-prism`) |
| Writes Gullu's comeback | Sarvam 105B (`sarvam-105b-conversations`) |
| Gives Gullu a voice | Bulbul v4 Flash (`bulbul:v4-flash`) |

Pain, illness or exhaustion always means rest with the streak kept, using a fixed reply and no jokes. The rule is in `lib/verdict.ts`.

Reps are counted on the device with MediaPipe pose detection. Video is never uploaded. Excuse audio goes to Sarvam to be transcribed; the last three excuses stay in the browser.

## Run it
Needs Node 22 or newer.

    npm install
    cp .env.example .env.local
    npm run dev

It starts with sample replies and uses no credits. For live replies, set `SARVAM_API_KEY` and `SARVAM_MOCK=0` in `.env.local`.

`npm test` checks streaks, rep counting and verdicts. `npm run voices` records any missing coach lines (about ₹1 for all of them).

To see the excuse call straight away, use "Demo: pretend I missed yesterday" at the bottom of the home screen.
