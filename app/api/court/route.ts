import { COURT_SCHEMA, courtPrompt, decide, matched, questions } from "@/lib/court";
import { desk } from "@/lib/desk";
import { asLink, converse, speak, translate, weigh } from "@/lib/sarvam";

/** One hearing. Prism weighs the reason, our rules decide, 105B writes the scene, Bulbul plays the parts. */
export const POST = desk(10, 0.5, async (said, body, l) => {
  const old = (Array.isArray(body.old) ? body.old : []).slice(0, 4).map(c => ({ text: String(c?.text ?? "").slice(0, 300), when: String(c?.when ?? "").slice(0, 40) })).filter(c => c.text);
  const w = await weigh(said.meaning, questions(old.map(c => c.text))), verdict = decide(w), health = w.rest >= 0.35, match = health ? null : matched(w.repeat, old.length);
  const prompt = courtPrompt({ language: l.chat ? l.en : "English", streak: Math.max(1, Math.round(Number(body.streak) || 1)), verdict, health, early: !!body.early, old: match === null ? undefined : old[match] });
  const scene = (await converse(prompt, [{ me: true, text: said.meaning }], COURT_SCHEMA)) as Record<string, unknown> | null, parts = ["other", "jugnu", "judge"] as const, voice = { other: l.cast?.other, jugnu: l.voice, judge: l.cast?.judge };
  if (!scene || parts.some(p => !scene[p])) throw new Error("The court had no words");
  const lines = await Promise.all(parts.map(async who => { const en = String(scene[who]).slice(0, 260), text = l.chat ? en : await translate(en, "en-IN", l.code); return { who, text, voice: asLink(await speak(text, l, voice[who])) }; }));
  return { heard: said.text, verdict, health, match, lines };
});
