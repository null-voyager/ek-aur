"use client";
import { useEffect, useState } from "react";
import { LESSONS, UNITS, type Lesson as L, type T } from "@/lib/content";
import { addDays, complete, dayKey, fresh, MAX_HEARTS, missedDay, refresh, saveStreak, type State } from "@/lib/state";
import { say } from "@/lib/voice";
import { Bell, Bolt, Flame, Gullu, Heart, Lock, Tick } from "@/components/Art";
import { Lesson } from "@/components/Lesson";
import { ExcuseCall } from "@/components/ExcuseCall";

const KEY = "ek-aur-v1";
type View = { v: "home" } | { v: "lesson"; l: L } | { v: "excuse" } | { v: "done"; xp: number } | { v: "rest" };

export default function Page() {
  const [s, setS] = useState<State | null>(null), [view, setView] = useState<View>({ v: "home" });
  useEffect(() => {
    const today = dayKey(); let x = fresh(today);
    try { x = { ...x, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch {}
    // Browser-only data, so it can only load after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(refresh(x, today));
  }, []);
  useEffect(() => {
    if (!s) return;
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch { try { localStorage.setItem(KEY, JSON.stringify({ ...s, excuses: s.excuses.map(e => ({ ...e, audio: undefined })) })); } catch {} }
  }, [s]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);
  if (!s) return <main className="app" aria-busy="true" />;
  const t = (x: T) => x[s.lang === "hi" ? 0 : 1], today = dayKey(), home = () => setView({ v: "home" });
  const up = (f: (s: State) => State) => setS(o => o && f(o));
  const rest = () => { up(o => o.last && o.streak ? { ...o, last: today } : o); setView({ v: "rest" }); };
  const missed = missedDay(s, today), nextId = LESSONS.find(l => !s.done.includes(l.id))?.id;

  if (view.v === "lesson") return <div className="app"><Lesson lesson={view.l} lang={s.lang} hearts={s.hearts} onQuit={home} onPain={rest}
    onHeart={n => up(o => ({ ...o, hearts: Math.max(0, Math.min(MAX_HEARTS, o.hearts + n)) }))}
    onDone={xp => { up(o => complete(o, view.l.id, xp, today)); say("done", s.lang); setView({ v: "done", xp }); }} /></div>;
  if (view.v === "excuse") return <div className="app"><ExcuseCall lang={s.lang} streak={s.streak} past={s.excuses}
    onExcuse={e => up(o => ({ ...o, excuses: [...o.excuses, { ...e, day: today }].slice(-3) }))}
    onSaved={() => { up(o => saveStreak(o, today)); home(); }} onRest={rest} onSkip={() => { up(o => ({ ...o, streak: 0 })); home(); }} /></div>;
  if (view.v === "done" || view.v === "rest") return <div className="app"><main className="lesson"><div className="mid ctr">
    <Gullu mood={view.v === "rest" ? "care" : "happy"} />
    <h1>{view.v === "rest" ? t(["Aaj aaram karo", "Rest today"]) : t(["Shabaash!", "Well done!"])}</h1>
    {view.v === "rest" ? <p>{t(["Streak safe hai. Dard na jaaye toh doctor ko dikhao. Seene mein dard ho toh turant madad lo.", "Your streak is safe. If the pain stays, see a doctor. For chest pain, get help right away."])}</p>
      : <div className="tally"><div><b>+{view.xp}</b>XP</div><div><b>{s.streak}</b>{t(["din ki streak", "day streak"])}</div></div>}
    </div><button className="btn" onClick={home}>{t(["Aage badho", "Continue"])}</button></main></div>;

  return <div className="app">
    <header className="top"><span className="stat" title="Streak"><Flame />{s.streak}</span><span className="stat" title="XP"><Bolt />{s.xp}</span><span className="stat" title="Hearts"><Heart />{s.hearts}</span>
      <button className="lang" onClick={() => up(o => ({ ...o, lang: o.lang === "hi" ? "en" : "hi" }))}>{s.lang === "hi" ? "English" : "Hinglish"}</button></header>
    <main>
      <div className="hello"><Gullu mood={missed ? "stern" : "happy"} /><p className="bubble">{missed ? t(["Arre! Kal kahan the? Bolo, sun raha hoon.", "Hey! Where were you? Go on, I'm listening."])
        : s.last === today ? t(["Aaj ka ho gaya. Mast! Mann ho toh ek aur?", "Today is done. Nice! Fancy one more?"])
        : t(["Main Gullu. Roz paanch minute, bas. Chalein?", "I'm Gullu. Five minutes a day, that's all. Ready?"])}</p></div>
      {missed && <div style={{ padding: "10px 20px 0" }}><button className="btn" onClick={() => { say("missed", s.lang); setView({ v: "excuse" }); }}>{t([`${s.streak} din ki streak bachao`, `Save your ${s.streak} day streak`])}</button></div>}
      {UNITS.map(u => <section key={u.color} style={{ "--c": u.color } as React.CSSProperties}>
        <div className={`unit ${u.color === "#F28A0F" ? "dark" : ""}`}><h2>{t(u.title)}</h2><p>{t(u.sub)}</p></div>
        <div className="path">{u.lessons.map((l, j) => { const done = s.done.includes(l.id), now = l.id === nextId;
          return <button key={l.id} className={`stop ${now ? "now" : ""}`} disabled={(!done && !now) || missed} style={{ "--x": `${[0, 56, -40][j]}px` } as React.CSSProperties}
            onClick={() => { say("start", s.lang); setView({ v: "lesson", l }); }}><span className="disc">{done ? <Tick /> : now ? <Bell /> : <Lock />}</span>{t(l.title)}</button>; })}</div>
      </section>)}
    </main>
    <footer className="foot"><p>{t(["Naye ho ya koi bimaari hai? Pehle doctor se poochho.", "New to exercise or have a condition? Ask a doctor first."])}</p>
      <button onClick={() => { up(o => ({ ...o, streak: Math.max(o.streak, 4), last: addDays(today, -2) })); home(); }}>{t(["Demo: kal ka workout miss karo", "Demo: pretend I missed yesterday"])}</button></footer>
  </div>;
}
