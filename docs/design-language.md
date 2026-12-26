# Trail: the design language of Ek Aur

A walk through quiet woods in the evening. Warm, slow and a little bit magic. The app should feel like a place you want to go back to, not a form you fill in.

## Five rules

1. **Nature explains everything.** If we need a new idea on screen, find it in the woods first.
2. **One thing at a time.** One big thing in the middle, one button at the bottom.
3. **Light means now.** Only the thing that matters now glows. Everything else stays quiet.
4. **Nothing jumps.** Things grow, flow, float and settle.
5. **Words like a friend.** Short, spoken, and in your language.

## The woods

| In the app | In the woods |
|---|---|
| Today's workout | A trail |
| An exercise | A stop on the trail |
| A rep | A ring in a tree |
| A workout you finished | A tree in your forest. Pines for the gym, round trees for home |
| Everything you've done so far | The same trail when you turn around |
| A muscle that is resting | Leaves growing back |
| A rest day | A camp |
| A missed day | A river over the trail |
| Making up for it | A bridge, one plank per squat |
| Your buddy | A firefly |

**The trail lies on the ground.** Its width is measured there, so it looks narrower where it runs sideways and its bends stay round. It has a darker edge of earth. Grass and stones stand beside it, never on it, and never behind the names of the stops. Nothing stands in the river. Jugnu waits beside the trail, where no name ever is.

**The woods go on to the horizon.** Trees too far away to see one by one stand on the hills. The moon rises behind those hills and never crosses words.

## Colour

Built on the Everforest palette. Evening colours: low contrast for the scene, high contrast for words.

| Name | Hex | Used for |
|---|---|---|
| Night | `#232a2e` | Behind everything |
| Dusk | `#2d353b` | Sky, text on bright buttons |
| Moss | `#425047` | The ground |
| Leaf | `#a7c080` | Go. The main button, the current stop, reps |
| Moonlight | `#dbbc7f` | One more. Jugnu. Nothing else is gold |
| Paper | `#e6dcc3` | Words that matter |
| Bark | `#d3c6aa` | The trail, other words |
| Mist | `#b1bbad` | Small words |
| River | `#7fbbb3` | Water, rest |
| Berry | `#e67e80` | Adalat, and the second tap before something is gone for good |

Things you can touch come closer to the light in four steps: sheet `#2f383d`, card `#3b464b`, chip `#414c51`, quiet button `#4a565a`.

- **Gold is rare on purpose.** If two things on a screen are gold, one of them is wrong.
- **Every word stands out from what is behind it,** at least 4.5 to 1. That includes words over the woods, in every language. Behind a heading over the woods lies dusk, exactly as tall as the words, and the far end of the trail fades out in it.

## Type

- **Figtree** for Latin letters and all numbers. Friendly, clear from far away.
- **Anek** for Indian scripts. It's one family drawn for ten scripts, so Tamil and Hindi look like the same app.
- **Noto** for Urdu, Kashmiri, Santali and Manipuri. Urdu's letters hang from their line, so inside a button they drop by a fifth of a letter (`--drop`) to stand in the middle.
- We bring our own letters for all 23 languages, so the app looks the same on every phone. Each file holds one script and loads only when it's needed. The list of languages has tiny files with only the letters of the names.
- Seven sizes: 15, 17, 19, 21, 24, 30, 40, and one huge number per screen.
- Sentence case everywhere. No capitals for labels. Quotes and apostrophes are curly, in every language.
- A line of short facts breaks between two facts, never inside one.
- Days, months and commas are written the way each language writes them. We bring these words ourselves, because browsers know only half of our languages.
- A number stays with its unit. "45 minutes" never breaks after the 45.
- Words we didn't write ourselves, yours or the model's, always wrap. Tamil and Malayalam have very long ones: an answer with such a word gets the smaller letters, so the word stays in one piece.

## Shape and space

- Round, but not perfect. Rings and hills are drawn by hand-like curves. Buttons are full pills, cards have 28px corners, small cards 22px, sheets 34px.
- What you tap during a workout is 52px or more on most phones, and nothing is ever smaller than 44px. In a gym your hands are sweaty.
- 24px from the edge of the screen. If it feels too empty, it's right.
- The trail begins below the words, however tall they are in your language. When they need more room, the view moves back a little, and the names stay easy to read. The stop in front of you always stays clear of the button.
- During a set the words come first. A long tip gets all its lines, and the rings take the room that is left. They move there smoothly.
- Every screen works from 320 × 568 up. With the phone on its side, words and buttons take one half and the picture the other. While you type, only what you need stays.
- Urdu and Kashmiri run from right to left, and so does the picture: the moon, the words and the buttons change sides.

## Touch

- **One tap is one tap.** A quick second one never presses the button that has just appeared.
- **What can't be taken back asks for a second tap,** on the same spot, in berry: erasing everything, starting again from 0, stopping early.
- **Everything else can be undone** or done again, so it never asks.
- Everything you can say can also be tapped.
- The choice you made is always in view when a list opens, even the last of 23 languages. The edge of a list fades only while there is more behind it.
- Back closes one thing at a time: the sheet, then the page, then the app.

## Motion

- You don't change pages, you walk. The trail stays behind every screen, and the view moves along it.
- The ring around the microphone follows your voice, and even a shout stays clear of the words around it.
- Jugnu leads. It flies to whatever is next, and it draws each ring by flying around it. When a sheet is open, that's where it sits.
- Walking to the next stop takes 1.7s, a sheet 0.5s. A ring takes as long as the rep, 2.6s. Everything eases out.
- With reduced motion on, things are simply there. The next stop stands still for a moment before its rings appear.

## Voice

| | Write | Don't write |
|---|---|---|
| Start | Start | Begin your workout journey |
| Good set | One more than last time | Crushed it! |
| Missed day | The trail washed out | You broke your streak |
| Illness | Case dismissed. Go and rest | Get well soon so you can get back on track! |
| Something broke | Something went wrong. Your streak is safe | Error 500 |

Jugnu talks like a friend who trains with you: warm, short, a little cheeky. It teases excuses and never people.

## Never

People drawn as figures, mascots with faces, pixel art, trophies, confetti, warning badges, guilt, jokes about bodies.

`tests/look.test.ts` checks the sizes, the gold, the berry and the tap targets, so they can't slip by accident.
