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
| Settings | the button at the top of the trail | track, days, language, sound, what Jugnu remembers, erase |
| Your cases | settings | every hearing, with your old excuses in your own voice |
| Growing back | "Change today", and every rest day | which muscles are ready. On a rest day this is what rest is for |
| Something broke, Nothing here | when it happens | a way back to the trail |

The rings of a workout are drawn like the inside of a tree: one ring for every set, and the gold one is the "one more".

## Approaches we considered for the forest

| Approach | Good | Not good | |
|---|---|---|---|
| **Turn around on the trail** | Same world, real depth, grows with you, one gesture | Needs better trees | **Picked** |
| An island seen from above | All trees at once | Looks like other apps, trees get tiny | |
| A long picture you scroll sideways | Simple | It's the old strip, only longer | |

## Still true

One thing on the screen. Gold belongs to "one more" and to Jugnu. No people, no pixel art, no points. Every new line of text needs all the languages, so there are as few new lines as possible.
