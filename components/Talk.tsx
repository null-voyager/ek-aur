"use client";
import { useEffect, useRef, useState } from "react";
import { talk, type Said } from "@/lib/ask";
import type { Key } from "@/lib/i18n";
import { getFood } from "@/lib/foods";
import { currentStop } from "@/lib/plan";
import { needed, newTrail, whereAmI, worked, type Today } from "@/lib/state";
import { curl, longWord } from "@/lib/scripts";
import { applyDo, remember, type Reply } from "@/lib/talk";
import { hush, play, speaking, wake } from "@/lib/voice";
import { reshape } from "./Trail";
import { Speak } from "./Speak";
import { Facts, Icon, Quote, Seat, Sheet, useApp } from "./ui";

/** Talking to Jugnu. It answers, and today's trail changes when you want it to. */
export function Talk({ onClose, onCourt }: { onClose: () => void; onCourt: () => void }) {
  const { s, up, t, L, today, fly, say } = useApp(), alive = useRef(true), past = useRef<{ me: boolean; text: string }[]>([]);
  const [busy, setBusy] = useState(false), [heard, setHeard] = useState(""), [reply, setReply] = useState<Reply | null>(null), [before, setBefore] = useState<{ day: Today | null } | null>(null), [note, setNote] = useState<Key | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; hush(); fly.mood = "rest"; }; }, [fly]);

  const ask = async (said: Said) => {
    wake(); setBusy(true); setNote(null); setReply(null); setHeard(said.text ?? ""); setBefore(null); fly.mood = "think";
    const day = s.day ?? newTrail(s, today), a = await talk(said, { day, at: currentStop(day), facts: s.facts.map(f => f.en), streak: s.streak, lang: L.code, past: past.current.slice(-6), where: whereAmI(s, today), today, days: s.days }, t);
    if (!alive.current) return; setBusy(false); fly.mood = "rest";
    if ("error" in a) { setNote(a.error); return; } if (!s.met) up(o => ({ ...o, met: true }));
    const { reply: r } = a, next = applyDo(day, r.do, s.log, today); past.current.push({ me: true, text: a.heard }, { me: false, text: r.say }); setHeard(a.heard); setReply(r);
    if (next !== day) { setBefore({ day: s.day }); up(o => reshape({ ...o, day }, () => next)); } if (r.remember) up(o => ({ ...o, facts: remember(o.facts, r.remember) }));
    fly.mood = "talk"; let raf = 0; const glow = () => { fly.level = speaking(); raf = requestAnimationFrame(glow); }; glow();
    const spoke = a.voice ? await (/^data:/.test(a.voice) ? play(a.voice) : say(a.voice)) : false; if (!spoke) await new Promise(x => setTimeout(x, 1400)); cancelAnimationFrame(raf);
    if (!alive.current) return; fly.mood = "rest"; fly.level = 0; if (r.do.type !== "court" || worked(s.day)) return; // a workout that has begun already counts, and "enough for today" is one tap away
    if (needed(s, today)) { if (s.streak > 0) onCourt(); } else { up(o => ({ ...o, day: null })); onClose(); } // an extra workout simply doesn't happen
  };

  const learnt = reply?.remember ? s.facts.filter(f => f.en.toLowerCase() === reply.remember!.en.toLowerCase()) : []; // only what is new. Settings has the whole list
  return <Sheet label={t("talk")} onClose={onClose} className="talk">
    <div className="lamp"><Seat size={2.3} /></div>
    <div className="mid" aria-live="polite">
      {heard && <p className="heard"><Quote>{heard}</Quote></p>}
      {busy ? <p className="reply sub">{t("thinking")}</p> : <p className={`reply ${reply && (reply.say.length > 90 || longWord(reply.say)) ? "long" : ""}`} key={reply?.say ?? note}>{note ? t(note) : reply ? curl(reply.say) : t("hello")}</p>}
      {!busy && !!reply?.food.length && <div className="chips">{reply.food.map(id => <span className="fact told" key={id}><span>{t.food(id)}{t.comma}<span className="one">{t("protein", { n: getFood(id)!.protein })}</span></span></span>)}</div>}
      {!busy && before && <div className="changed"><span><Icon n="check" size={20} />{t("changed")}</span><button onClick={() => { up(o => ({ ...o, day: before.day })); setBefore(null); }}><Icon n="undo" size={20} />{t("undo")}</button></div>}
      {!busy && learnt.length > 0 && <div className="facts"><span>{t("remembers")}</span><Facts list={learnt} /></div>}
      {!busy && !reply && <div className="chips">{(s.day ? ["ex_shoulder", "ex_food", "ex_time"] as const : ["ex_food"] as const).map(k => <button className="chip" key={k} onClick={() => void ask({ text: t(k) })}>{t(k)}</button>)}</div>}
    </div>
    <Speak onSaid={x => void ask(x)} busy={busy} hint={t("tap_talk")} />
    {s.facts.length > 0 && !busy && !reply && <div className="facts"><span>{t("remembers")}</span><Facts list={s.facts.slice(-3)} /></div>}
    {!L.voice && !busy && !reply && <p className="sub ctr writes">{t("screen_only")}</p>}
  </Sheet>;
}
