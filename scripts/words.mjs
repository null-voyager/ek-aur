// Translates the app with Sarvam and saves the words in lib/i18n, so nothing is ever paid for twice.
//   npm run words                      what is missing, and about what it costs
//   npm run words -- --pay             translate all of it
//   npm run words -- --pay --only=hi,bn
import { readFileSync, writeFileSync } from "node:fs";
import en from "../lib/i18n/en.json" with { type: "json" };
import { FOODS } from "../lib/foods.ts";
import { LANGS } from "../lib/langs.ts";
import { MOVES } from "../lib/moves.ts";
import { digits, holes, ownScript } from "../lib/scripts.ts";

const has = x => process.argv.includes(x), only = process.argv.find(x => x.startsWith("--only="))?.slice(7).split(",");
const KEY = process.env.SARVAM_API_KEY ?? "";

/** What a word means where English has two meanings, or where the place on the screen matters. */
const NOTES = {
  mu_back: "the body part", mu_core: "the belly muscles", back: "button: go to the screen before", close: "button", next: "button: the next question", go: "button: start this set now", done: "button: I finished this set", done_change: "button: close this window",
  rest: "a short pause between two sets", rest_day: "a day without training", start: "button: begin today's workout", keep_going: "button: carry on with the workout", not_today: "button: I won't train today", early: "the same words as a question, at the start of a hearing",
  one_more: "a tiny label under an exercise, only these two words", swap: "button: give me another exercise instead", sore: "asks which muscles feel stiff or tired after training, not about pain", gentle: "a day with easier exercises", resting: "write it like: Resting: {muscles}", in_a_row: "the shortest label possible: {n} workouts in a row",
  next_trail: "{day} is a weekday", washed_out: "the forest path is broken by a river, because a workout was missed", you_missed: "said gently: {day} went by without training. {day} is a weekday", first_trail: "button", sample: "button: show me the app as it looks on day 24", summons: "a hearing in a small court. Use the everyday word for a court, like Adalat", unbroken: "the streak is safe until the court has heard you",
  other_side: "the lawyer who argues against you", for_you: "{jugnu} is speaking on your behalf in court", you_on: "who said it and when, under a recording", take_deal: "button: I accept", no_deal: "button: no, my streak starts again from 0", no_deal_sure: "the same button after the first tap, when the app asks for a second tap to be sure", go_after_all: "button", thanks: "button", bridge: "a short line under a counter, while you build a bridge",
  crossed: "you crossed the river", walk_on: "button: go on along the path", trees: "one tree for every workout", leaves: "muscles recovering, shown as leaves growing back", excused: "the court accepted the reason", paid: "the case ended with 20 squats", paid_short: "the case ended with 5 minutes of exercise", lost: "the streak started again from 0", private: "shown instead of a reason about health",
  track: "gym or home", erase_sure: "button, shown after the first tap", you: "the user is speaking", judge: "the everyday word for a judge", finish: "button: end the workout", enough: "button: stop the workout here", enough_sure: "the same button after the first tap, when the app asks for a second tap to be sure", next_stop: "button: go to the next exercise on the path", walking: "{move} is the next exercise", you_did: "above the number of reps", get_set: "just before a set starts", set_of: "write it like: set {a}/{b}", play_old: "button: play the old excuse in the person's own voice",
  re_rest: "your gym buddy says it warmly on a day without a workout: today you only rest, and resting makes the muscles stronger", miss_day: "button: try out what happens when a day is missed", leave_sample: "button: start with my own trail", remembers: "{jugnu} is a name, a list follows", forget: "button", step_up: "a harder step than last time", train_anyway: "button on a rest day", old_rain: "a lazy excuse, said to a friend", v_one_more: "the coach shouts this for the last rep", v_go: "the coach starts a set", ex_rain: "an excuse", fact_veg: "a person who eats vegetarian food",
  co_other: "the other lawyer in court, very serious", co_judge: "a dry, kind judge: rain is no reason, because squats are done indoors", co_judge_early: "a judge, dry and kind", co_judge_ill: "a kind judge", co_jugnu: "your buddy defends you: one rainy day does not change what kind of person they are", co_jugnu_ill: "your buddy defends you in court", co_other_ill: "the other lawyer gives up politely", early_sub: "the streak cannot break before the hearing is over. Use the everyday word for a court, like Adalat", still: "the streak is still {n}", you_missed_n: "said gently: {n} training days went by", tell_court: "button. Use the everyday word for a court, like Adalat", re_else: "a stop is one exercise on the path", change_today: "button: change today's workout", paused: "the counting is paused", screen_only: "{jugnu} is a name", erase: "button: delete all my data",
  forest: "the title of a page: my own forest, one tree for every workout", walk_back: "a hint: pull down with a finger to walk further back between the trees, to older workouts", sound: "a switch that turns the sound on or off", mic_tip: "a short question from the gym buddy, beside the microphone button. Tired is after training, not pain", no_cases: "the court is the small one that listens when a workout was missed. Use the everyday word for a court, like Adalat. Breaks means the streak ends", kept_here: "{jugnu} and {sarvam} are names. The court is the small one, like Adalat", broken: "the app had an error, but the streak is not lost", try_again: "button", lost_page: "a page that does not exist. The path is one through a forest", to_trail: "button: go back to today's workout",
  ex_rain_now: "a reason for not training today, said right now", ex_fever_now: "a reason for not training today, said right now, by the person who has the fever", last_time: "the numbers from the last workout follow, like 3 × 10", install: "button: keep the app on the first screen of the phone", warm_up: "a tiny label under the first, light exercise", hands_free: "said just before a set starts, while the app counts out loud",
};
const SETS = { words: en, moves: Object.fromEntries(MOVES.flatMap(m => [[`m_${m.id}`, m.name], [`c_${m.id}`, m.cue]])), foods: Object.fromEntries(FOODS.map(f => [`f_${f.id}`, f.name])) };
const POLITE = { hi: "आप", bn: "আপনি", ta: "நீங்கள்", te: "మీరు", mr: "तुम्ही", gu: "તમે", kn: "ನೀವು", ml: "നിങ്ങൾ", pa: "ਤੁਸੀਂ", od: "ଆପଣ", as: "আপুনি", ur: "آپ", ne: "तपाईं", mai: "अहाँ", kok: "तुमी", doi: "तुस", sa: "भवान्", sd: "तव्हां", ks: "توٚہؠ", brx: "नोंथाङा", sat: "ᱟᱢ", mni: "ꯅꯍꯥꯛ" };

const TRAIL = { hi: "रास्ता", bn: "পথ", ta: "பாதை", te: "దారి", mr: "वाट", gu: "રસ્તો", kn: "ದಾರಿ", ml: "വഴി", pa: "ਰਾਹ", od: "ବାଟ", as: "বাট", ur: "راستہ", ne: "बाटो", mai: "बाट", kok: "वाट", doi: "रस्ता", sa: "मार्गः", sd: "रस्तो", ks: "وَتھ", brx: "लामा", sat: "ᱦᱚᱨ", mni: "ꯂꯝꯕꯤ" };

async function translate(l, two, list, again = true) {
  const system = `You are a careful translator and a native speaker of ${l.en} (${l.name}). You translate a friendly gym app for India from English into ${l.en}. People of every age read it on a phone, so write short, warm, everyday ${l.en} that sounds natural when read aloud. Translate the meaning, not the words. Never stiff or bookish.

Rules
- Write every single word in the ${l.en} script. No Latin letters anywhere, except inside curly brackets.
- Use the normal ${l.en} word when people have one: days of the week, body parts, start, close, back, next, rest, yes and no words. Only gym words with no everyday local word stay English in sound, such as gym, set, squat, plank, press, protein, and those are spelled in the ${l.en} script. Names of exercises keep their English sound, spelled in the ${l.en} script.
- Say "you" politely and warmly, with ${POLITE[two]}.
- Today's workout is shown as a "trail", a path through a forest. Always call it ${TRAIL[two]}.
- "Streak" means planned workouts in a row without missing one.
- Where the language allows it, never show whether the user is a man or a woman.
- Keep everything in curly brackets, like {n} or {jugnu}, exactly as it is.
- Buttons and labels stay as short as the English. No full stop where the English has none.

Answer as JSON with the same keys. The notes only explain. Never write them in the answer.`;
  const keys = Object.keys(list), user = `Lines:\n${JSON.stringify(list, null, 1)}\n\nNotes:\n${keys.filter(k => NOTES[k]).map(k => `${k}: ${NOTES[k]}`).join("\n") || "m_ are names of exercises, c_ say how to do them, f_ are everyday Indian foods."}`;
  const schema = { name: "words", strict: true, schema: { type: "object", additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map(k => [k, { type: "string" }])) } };
  const r = await fetch("https://api.sarvam.ai/v2/chat/completions", { method: "POST", headers: { "content-type": "application/json", "api-subscription-key": KEY }, body: JSON.stringify({ model: "sarvam-105b", reasoning_effort: null, max_tokens: 9000, temperature: 0.2, response_format: { type: "json_schema", json_schema: schema }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  const j = await r.json(), u = j.usage ?? {}; let cost = ((u.prompt_tokens ?? 0) * 10 + (u.completion_tokens ?? 0) * 25) / 1e6, got = {}; try { got = JSON.parse(j.choices[0].message.content); } catch { console.log(`  ${l.en}: not readable (${j.choices?.[0]?.finish_reason}, ${u.completion_tokens} tokens)`); }
  const good = Object.fromEntries(Object.entries(got).filter(([k, v]) => k in list && typeof v === "string" && v.trim() && ownScript(two, v) && holes(v) === holes(list[k])).map(([k, v]) => [k, digits(v.trim())]));
  if (has("--why")) for (const [k, v] of Object.entries(got).filter(([k]) => !good[k]).slice(0, 4)) console.log(`  ${l.en} refused ${k}: ${v}`);
  const bad = Object.fromEntries(Object.entries(list).filter(([k]) => !good[k])); if (again && Object.keys(bad).length) { const more = await translate(l, two, bad, false); Object.assign(good, more.good); cost += more.cost; }
  return { good, cost };
}

let total = 0; const jobs = [];
for (const l of LANGS) {
  const two = l.code.split("-")[0]; if (two === "en" || (only && !only.includes(two))) continue;
  const file = new URL(`../lib/i18n/${two}.json`, import.meta.url), had = JSON.parse(readFileSync(file, "utf8")), size = l.chat ? 200 : 45, parts = Object.values(SETS).flatMap(set => { const e = Object.entries(set).filter(([k]) => !had[k]); return Array.from({ length: Math.ceil(e.length / size) }, (_, i) => Object.fromEntries(e.slice(i * size, (i + 1) * size))); }), n = parts.reduce((a, p) => a + Object.keys(p).length, 0);
  if (!n) continue; console.log(`${l.en}: ${n} missing, about ₹${(n * 0.0011).toFixed(2)}`);
  if (has("--pay")) jobs.push(async () => {
    const all = await Promise.allSettled(parts.map(p => translate(l, two, p))), now = { ...had }; for (const a of all) if (a.status === "fulfilled") { Object.assign(now, a.value.good); total += a.value.cost; } else console.log(`  ${l.en}: ${a.reason.message}`);
    const order = Object.values(SETS).flatMap(Object.keys), out = order.filter(k => now[k]).map(k => ` ${JSON.stringify(k)}: ${JSON.stringify(now[k])}`); writeFileSync(file, out.length ? `{\n${out.join(",\n")}\n}\n` : "{}\n"); console.log(`  ${l.en}: ${out.length} of ${order.length} saved`);
  });
}
while (jobs.length) await Promise.all(jobs.splice(0, 3).map(f => f()));
if (has("--pay")) console.log(`Paid about ₹${total.toFixed(2)}`);
