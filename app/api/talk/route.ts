import { desk } from "@/lib/desk";
import { loadWords } from "@/lib/i18n";
import { getMove } from "@/lib/moves";
import type { Day, Stop } from "@/lib/plan";
import { asLink, converse, speak, translate } from "@/lib/sarvam";
import { REPLY_SCHEMA, clean, talkPrompt } from "@/lib/talk";

const texts = (v: unknown, n: number, long: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-n).map(x => x.slice(0, long)) : []);

/** Jugnu listens, answers and, if you ask, changes today's trail. */
export const POST = desk(30, 1, async (said, body, l) => {
  const raw = (body.day ?? {}) as Day, stops = (Array.isArray(raw.stops) ? raw.stops : []).filter((s): s is Stop => !!s && !!getMove(s.move)).slice(0, 12).map(s => ({ ...s, did: Array.isArray(s.did) ? s.did : [] }));
  const day: Day = { place: raw.place === "home" ? "home" : "gym", minutes: Number(raw.minutes) || 15, avoid: [], resting: texts(raw.resting, 6, 12) as Day["resting"], stops };
  const own = await loadWords(l.code), words = l.chat ? own : await loadWords("en-IN"), past = (Array.isArray(body.past) ? body.past : []).slice(-6).map(p => ({ me: !!p?.me, text: String(p?.text ?? "").slice(0, 400) })), language = l.chat ? l.en : "English";
  const facts = texts(body.facts, 8, 60), prompt = talkPrompt({ day, facts, streak: Number(body.streak) || 0, language, at: Number(body.at) || 0, plain: !l.chat, tone: [words.re_shoulder ?? "", words.re_food ?? "", words.re_time ?? ""] });
  const answer = clean(await converse(prompt, [...past, { me: true, text: said.meaning }], REPLY_SCHEMA), day, facts, said.meaning);
  if (!answer.say) return { heard: said.text, reply: { ...answer, say: own.re_else ?? "" }, voice: asLink(await speak(own.re_else ?? "", l)) };
  if (!l.chat) { const [say, fact] = await Promise.all([answer.say, answer.remember?.en ?? ""].map(x => translate(x, "en-IN", l.code))); answer.say = say; if (answer.remember) answer.remember.text = fact || answer.remember.en; }
  return { heard: said.text, reply: answer, voice: asLink(await speak(answer.say, l)) };
});
