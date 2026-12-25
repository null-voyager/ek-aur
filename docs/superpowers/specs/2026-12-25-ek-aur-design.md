# Ek Aur: design

Agreed in conversation on 25 December 2026. This is the short version of what we said yes to.

## The story

Sometimes the streak must be kept. Sometimes you really have no option, the streak breaks anyway, and that hurts even though nobody could have avoided it. **Ek Aur doesn't let that happen.** Before a streak breaks, you get a hearing.

One more rep when you can. One more chance when you can't. *Ek aur rep. Ek aur mauka.*

## Who it is for

People in India who train at a gym, and people who train at home with nothing. Beginners first. Everyone uses it in their own language.

## Core principles

1. **Two tracks, one streak.** Gym uses machines and weights, about 45 minutes. Home uses a floor, a wall and a chair, about 15 minutes. You can switch for a day and the streak carries on.
2. **The streak counts planned days only.** You pick your days. Rest days never hurt it. An extra workout on a rest day grows a tree in your forest, but the streak doesn't move.
3. **Nothing breaks until you've been heard.** A case waits until you come back, however long that takes.
4. **If the judge isn't sure, you win.** Pain, illness, injury and exhaustion always win. You lose a streak only by turning down the deal.
5. **One "one more" a day.** Every workout has exactly one small step past last time.
6. **Talk first, tapping always works.**
7. **One thing on the screen.** During a set you see the count.
8. **Tease the excuse, never the person.** Nothing about weight, looks, religion or caste.

## What a person does

**First time:** choose a language, choose gym or home, choose days. Three taps.

**A normal day:** the trail for today is waiting, with about five stops. Jugnu asks how you are. Say "my shoulder feels off" or "only 20 minutes" and the trail changes. At each stop the coach counts, and each rep draws a ring, like in a tree. The gold stop is the one where you do one more than last time. At the end a tree is planted, the streak goes up, and Jugnu suggests something to eat.

**A day you can't:** tap "Not today", or come back after missing a planned day. The trail is washed out by a river. You tell the court what happened, out loud. The other side plays your old excuse in your own voice. Jugnu defends you with your record. The judge decides:

| What happened | Result |
|---|---|
| You couldn't help it, or it isn't clear | Case dismissed. The streak stays |
| You could have gone | 20 squats for a missed day, or a 5 minute home trail if it's still today. The streak stays |
| You turn the deal down on a missed day | The streak starts again from 0 |

Each squat lays one plank of a bridge over the river.

Two details: saying "Not today" early can never reset the streak, because the day isn't over. And the same excuse a second time has to be a stronger one.

## Jugnu

One buddy runs through the whole app: plans, counts, talks food, defends you. No face and no cartoon, only a small warm light. Jugnu means firefly, and takes the local word in other languages, such as Minmini in Tamil and Jonaki in Bengali.

You can discuss anything with Jugnu. It remembers simple facts you tell it, kept on your device. It chooses exercises and food from lists we have checked, so the model does the talking and our rules do the choosing. It offers only food you eat, and it only says it changed the trail when the trail really changed. Pain or illness gets rest and "see a doctor", never treatment.

## Approaches we considered

| Approach | Good | Not good | |
|---|---|---|---|
| **Copy Fitbod's planning, show it as a trail, run it by voice, add Adalat** | Useful every day, and memorable on the day you skip | Most parts to build | **Picked** |
| Court only: an app that only hears excuses | Quick to build, funny | Nothing to do on a normal day | |
| Chat with an AI trainer | Simplest | Every chatbot does this, and it plans badly on its own: in our test it gave squats to someone with tired legs | |

How we plan a workout follows Fitbod's idea: your time, your place, your last sessions, and which muscles have rested. None of its text, art or code is used.

## Languages

All 22 official Indian languages and English. Sarvam can hear and translate all of them. Its voices speak 10 of them and English, so in the other 12 Jugnu shows text.

## Where Sarvam is used

| Job | Product |
|---|---|
| Hear you, in any of the languages or a mix | Saaras v4 |
| Talk as Jugnu, write the court's lines | Sarvam 105B |
| Weigh the reason: need rest, couldn't help it, used before | Sarvam Prism |
| Speak as Jugnu, the other side and the judge | Bulbul v4 Flash |
| Replies in the 12 languages 105B doesn't write well | Sarvam Translate |
| The words on the screens, made once and saved in the repo | Sarvam 105B |

## Limits we accept in the prototype

- Data stays in the browser. No accounts.
- The coach counts at a steady pace and you follow. It does not watch you.
- People can lie to the court. That's fine: breaking an honest person's streak is worse.
- Live talking costs credits, so there are daily limits. Without a key the app runs on sample answers.

## Not doing

Calorie counting, weight tracking, a feed, a shop, points, leagues.
