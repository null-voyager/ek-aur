# The night of polish: design

Asked for on 26 December 2026: "work on the app all night, find bugs, refine the app, make it more polished, test it rigorously … add the necessary pages that aren't there … make the UI better and more consistent". And: "especially work on the forest thing". The owner was asleep, so the choices below were made for them. They can change any of them.

## What was wrong

| | |
|---|---|
| **The forest** | A list page with a strip of clip-art on top. You couldn't touch a tree, and settings were hidden underneath |
| **Missing pages** | No way to look back at a workout. No settings page. Nothing friendly when something breaks |
| **Bugs** | 15 found by reading and then proven in the running app. They are listed in the plan |
| **Real use** | 1.7 seconds between "Go" and the first rep. The screen could fall asleep. No signal in the gym meant no app |

## The forest

The trail is what's ahead of you. **The forest is the same trail when you turn around.** Every workout you did stands beside it as a tree.

- One picture, full screen, in the same world as the trail. Nothing else on the page but the number of trees and one card.
- Pull the woods towards you to walk back through your workouts. Jugnu flies from tree to tree, the camera leans towards the tree you're at, and the card says which day it was.
- Tap the tree or the card to open that workout.
- Pines grow at the gym and round trees at home. A longer workout grows a taller tree. A tree never changes its look.
- One tree stands alone in a meadow. Six are a start. Ninety are a wood. The growing is the reward.

## The pages

| Page | How you get there | What it's for |
|---|---|---|
| Trail | home | today |
| Forest | the tree button on the trail | everything you've done |
| A workout | tap a tree | its rings, what you lifted, every set |
| Settings | the button at the top of the trail | gym or home, days, language, sound, what Jugnu remembers, erase |
| Your cases | settings | every hearing, with your old excuses in your own voice |
| Growing back | "Change today", and every rest day | which muscles are ready. On a rest day this is what rest is for |
| Something broke, Nothing here | when it happens | a way back to the trail |

The rings of a workout are drawn like the inside of a tree: one ring for every set, and the gold one is the "one more".

## Choices made while you slept

Each of these can be turned around in a few minutes. Just say so.

**The day and the streak**

- A day ends at three in the morning, so a workout that ends after midnight still counts for the evening it began.
- Changing your training days counts from today. The past stays as it was.
- A workout that was finished but never closed is kept.
- "One more" goes to an exercise that still has room to grow, so no number grows for ever.

**Before something is gone for good**

- Starting again from 0, stopping a workout early and erasing everything ask for a second tap on the same spot. Nothing else ever asks "are you sure?".
- A quick second tap never presses the button that has just appeared.

**During a set**

- There are five seconds to get into position. A tap on the rings starts at once.
- In a plank the coach says ten, twenty, thirty, up to sixty.
- The screen stays awake, and the choice of sound or silence is remembered.
- When an iPhone is switched to silent, the coach should be silent too, and the count stays on the screen. Being louder than the switch would stop your own music in the gym. We couldn't try this on a real iPhone yet.

**Jugnu**

- It knows which day it is, your training days and what you did last time. All of that is counted by us, because the model got it wrong when we let it count.
- On rest days and after the workout it talks about resting, and makes a trail only when you ask for one.
- "At home today, only ten minutes" changes the place and the time together.

**When something doesn't work**

- No signal: the app opens, a whole workout runs, and the coach's voice in Hindi and English is there, in other languages the lines it has said before. Jugnu has a few answers of its own.
- Our server or Sarvam is slow: we stop waiting after 25 seconds. A typed or tapped excuse is then judged by our own rules.
- The court's scene can't be written: you win, unless it was only rain, because our own lines know that case.
- Damaged data is repaired. What can't be repaired is left out, and the streak is kept.

**The look**

- Seven text sizes instead of seventeen, and one step of grey lighter for small words, because some were hard to read over the woods.
- Our own letters for all 23 languages. Before this, ten scripts were drawn with whatever the phone had. The first screen loads 77 KB of letters.
- Settings are behind the day name at the top left. "Growing back" shows which muscles are ready.
- On short phones the finish shows one food instead of three, so the new tree has room.
- The trail lies on the ground like a real path, with round bends and an edge of earth. The river has banks and ripples.
- The forest grows up to the horizon. Trees too far away to see one by one stand on the hills, so ninety look like many more than twenty-three.
- The moon rises over the hills and never crosses words. Jugnu waits beside the trail, where no name ever is.
- The phone can lie on its side, on every screen: words and buttons on one half, the picture on the other. The installed app turns with the phone.
- A link to the app shows a picture when you share it.

**The words**

- Every line was read again by hand in all 23 languages, with the names of the exercises and foods and every tip. 935 older lines changed. Some had the wrong food, the wrong body part or uncooked rice.
- "Gym or home" instead of "Track", because nobody calls it a track.
- "Not today" offers reasons in the present: "it's raining", not "it was raining".
- Day letters, months and commas are ours in every language, because browsers know only half of them.
- The smaller languages were corrected from what we know, not by native speakers: Kashmiri, Bodo, Santali, Manipuri, Dogri, Konkani, Maithili, Sindhi and Sanskrit. Please let someone who speaks them have a look.

## Approaches we considered for the forest

| Approach | Good | Not good | |
|---|---|---|---|
| **Turn around on the trail** | Same world, real depth, grows with you, one gesture | Needs better trees | **Picked** |
| An island seen from above | All trees at once | Looks like other apps, trees get tiny | |
| A long picture you scroll sideways | Simple | It's the old strip, only longer | |

## Still true

One thing on the screen. Gold belongs to "one more" and to Jugnu. No people, no pixel art, no points. Every new line of text needs all the languages, so there are as few new lines as possible.
