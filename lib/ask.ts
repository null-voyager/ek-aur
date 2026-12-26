import type { T } from "./i18n.ts";
import type { Case, Where } from "./state.ts";
import { oldExcuses, type Verdict } from "./court.ts";
import { clean, isOff, type Reply } from "./talk.ts";
import type { Day } from "./plan.ts";

export type Fail = { error: "unheard" | "limit" | "offline" };
export type Said = { blob?: Blob; text?: string };
export type Talked = { heard: string; reply: Reply; voice?: string };
export type Heard = { heard: string; verdict: Verdict; health: boolean; match: number | null; lines: { who: "other" | "jugnu" | "judge"; text: string; voice?: string }[] };
/** The preview page has no server, so it answers from samples. */
export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";

const PATIENCE = 25000; // on a very slow connection we stop waiting, so nobody is stuck on "Thinking"
async function post<R>(path: string, said: Said, body: unknown): Promise<R | Fail | null> {
  if (PREVIEW) return null;
  const f = new FormData(); if (said.blob) f.set("audio", said.blob); if (said.text) f.set("text", said.text); f.set("body", JSON.stringify(body));
  try { const r = await fetch(path, { method: "POST", body: f, signal: AbortSignal.timeout?.(PATIENCE) }); const j = await r.json(); return j.sample ? null : r.ok ? j : { error: j.error ?? "offline" }; } catch { return { error: "offline" }; }
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Sample answers understand a few words, enough to try the app without a key. */
export async function talk(said: Said, o: { day: Day; at: number; facts: string[]; streak: number; lang: string; past: { me: boolean; text: string }[]; where?: Where; today?: string; days?: number[] }, t: T): Promise<Talked | Fail> {
  const live = await post<Talked>("/api/talk", said, o), plain = !!said.text && [t("ex_shoulder"), t("ex_time")].includes(said.text); // these two are clear enough to do without internet
  if (live && !(plain && "error" in live)) return live;
  await wait(900); const off = isOff(o.where), x = (said.text ?? "").toLowerCase(), is = (k: "ex_shoulder" | "ex_food" | "ex_time", re: RegExp) => said.text === t(k) || re.test(x);
  const mins = Number(x.match(/\b(\d{1,2})\b/)?.[1]) || 20, a = (say: string, act: object = {}, voice?: string): Talked => ({ heard: said.text ?? t("ex_food"), reply: clean({ say, ...act }, o.day, [], "", off), voice });
  if (!off && is("ex_shoulder", /shoulder|kandh|कंध/)) return a(t("re_shoulder"), { act: "skip", muscle: "shoulders" }, "re_shoulder");
  if (is("ex_time", /minute|मिनट|\bmin\b/)) return a(mins === 20 ? t("re_time") : t("re_else"), { act: "minutes", minutes: mins }, mins === 20 ? "re_time" : "re_else");
  if (!said.text || is("ex_food", /eat|food|khan|खा|diet|protein/)) return a(t("re_food"), { food: ["curd", "roasted_chana", "dal_roti"] }, "re_food");
  return off ? a(t("re_rest"), {}, "re_rest") : a(t("re_else"), {}, "re_else");
}

/** A case. When the server can't be reached, our own rules judge what was typed or tapped. A recording they can't hear. */
export async function hearing(said: Said, o: { lang: string; streak: number; early: boolean; cases: Case[]; when: string[] }, t: T, local = false): Promise<Heard | Fail> {
  const old = oldExcuses(o.cases).slice(0, 4), live = local ? null : await post<Heard>("/api/court", said, { lang: o.lang, streak: o.streak, early: o.early, old: old.map((c, i) => ({ text: c.text, when: o.when[i] })) }); if (live && !("error" in live && said.text)) return live;
  await wait(1200); const x = (said.text ?? "").toLowerCase(), is = (...k: Parameters<T>[0][]) => k.some(k => said.text === t(k)), ill = is("ex_fever", "ex_fever_now") || /fever|ill|sick|hospital|pain|hurt|bukhar|बुखार|दर्द|अस्पताल/.test(x), n = { n: o.streak };
  const line = (who: "other" | "jugnu" | "judge", k: Parameters<T>[0]) => ({ who, text: t(k, n), voice: k === "co_jugnu" && o.streak !== 23 ? undefined : k }); // that recording says 23
  const rain = !said.text || is("ex_rain", "ex_rain_now") || /rain|barish|baarish|बारिश/.test(x), sure = !ill && rain; // anything else it can't judge, so you win
  if (!sure) return { heard: said.text!, verdict: "dismissed", health: ill, match: null, lines: [line("other", ill ? "co_other_ill" : "co_other_new"), line("jugnu", "co_jugnu_ill"), line("judge", "co_judge_ill")] };
  return { heard: said.text ?? t(o.early ? "ex_rain_now" : "ex_rain"), verdict: "deal", health: false, match: old.length ? 0 : null, lines: [line("other", old.length ? "co_other" : "co_other_new"), line("jugnu", "co_jugnu"), line("judge", o.early ? "co_judge_early" : "co_judge")] };
}
