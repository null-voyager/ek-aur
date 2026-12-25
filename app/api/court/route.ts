import { NEEDS_REST, courtPrompt, decide, matched, questions, sceneFrom } from "@/lib/court";
import { desk } from "@/lib/desk";
import { loadWords } from "@/lib/i18n";
import { asLink, compose, speak, translate, weigh } from "@/lib/sarvam";

/** One hearing. Prism weighs the reason, our rules decide, 105B writes the scene, Bulbul plays the parts. */
export const POST = desk(10, 0.5, async (said, body, l) => {
  const old = (Array.isArray(body.old) ? body.old : []).slice(0, 4).map(c => ({ text: String(c?.text ?? "").slice(0, 300), when: String(c?.when ?? "").slice(0, 40) })).filter(c => c.text);
  const w = await weigh(said.meaning, questions(old.map(c => c.text))), health = w.rest >= NEEDS_REST, match = health ? null : matched(w.repeat, old.length), verdict = decide(w, match !== null);
  const own = await loadWords(l.code), words = l.chat ? own : await loadWords("en-IN"), streak = Math.max(1, Math.round(Number(body.streak) || 1)), parts = ["other", "jugnu", "judge"] as const, voice = { other: l.cast?.other, jugnu: l.voice, judge: l.cast?.judge };
  const keys = health ? { other: "co_other_ill", jugnu: "co_jugnu_ill", judge: "co_judge_ill" } : { other: match === null ? "co_other_new" : "co_other", jugnu: "co_jugnu", judge: verdict === "dismissed" ? "co_judge_ill" : body.early ? "co_judge_early" : "co_judge" };
  const ours = (w: typeof own) => ({ other: "", jugnu: "", judge: "", ...Object.fromEntries(parts.map(p => [p, (w[keys[p]] ?? "").replace("{n}", String(streak))])) });
  const prompt = courtPrompt({ language: l.chat ? l.en : "English", streak, verdict, health, early: !!body.early, plain: !l.chat, tone: ours(words), old: match === null ? undefined : old[match] });
  const scene = sceneFrom(await compose(prompt, said.meaning)) ?? sceneFrom(await compose(prompt, said.meaning)); // now and then it comes out broken, so we ask once more
  const fits = !!scene || health || said.text === own.ex_rain; if (!fits) Object.assign(keys, { other: "co_other_new", jugnu: "co_jugnu_ill", judge: "co_judge_ill" }); // our own lines only know illness and rain, so any other reason wins
  const lines = await Promise.all(parts.map(async who => { const text = !scene ? ours(own)[who] : l.chat ? scene[who] : await translate(scene[who], "en-IN", l.code); return { who, text, voice: asLink(await speak(text, l, voice[who])) }; }));
  return { heard: said.text, verdict: fits ? verdict : "dismissed", health, match: fits ? match : null, lines };
});
