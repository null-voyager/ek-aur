"use client";
import { useState } from "react";
import type { Lesson as L, Step, T } from "@/lib/content";
import type { Lang } from "@/lib/state";
import { say } from "@/lib/voice";
import { Gullu, Heart } from "./Art";
import { Hold, Move } from "./Move";

export function Lesson({ lesson, lang, hearts, onHeart, onQuit, onPain, onDone }: { lesson: L; lang: Lang; hearts: number;
  onHeart: (n: number) => void; onQuit: () => void; onPain: () => void; onDone: (xp: number) => void }) {
  const t = (x: T) => x[lang === "hi" ? 0 : 1];
  const [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), [checked, setChecked] = useState(false), [xp, setXp] = useState(0);
  const s: Step = lesson.steps[i];
  const next = (gain: number) => {
    const total = xp + gain; setXp(total); setPick(null); setChecked(false);
    if (i + 1 < lesson.steps.length) setI(i + 1); else onDone(total);
  };
  const right = s.k === "quiz" && pick === s.a, exercising = hearts === 0 || s.k === "move" || s.k === "hold";
  return <main className="lesson">
    <div className="bar"><button className="x" aria-label={t(["Band karo", "Close"])} onClick={onQuit}>×</button>
      <div className="track" role="progressbar" aria-valuenow={i} aria-valuemax={lesson.steps.length} aria-label={t(["Lesson progress", "Lesson progress"])}><i style={{ width: `${(i / lesson.steps.length) * 100}%` }} /></div>
      <span className="stat"><Heart />{hearts}</span></div>
    <div className="mid" key={`${i}-${hearts === 0}`}>
      {hearts === 0 ? <>
        <p className="note bad">{t(["Hearts khatam! 5 squats karo, 3 hearts wapas.", "Out of hearts! Do 5 squats to win back 3."])}</p>
        <Move move="squat" reps={5} tip={["Dil jeetna padta hai.", "Hearts are earned here."]} lang={lang} onDone={() => { onHeart(3); setPick(null); setChecked(false); }} /></>
      : s.k === "learn" ? <><Gullu /><h1>{t(s.title)}</h1><p>{t(s.body)}</p></>
      : s.k === "quiz" ? <><h1>{t(s.q)}</h1><div className="opts">{s.opts.map((o, j) =>
          <button key={j} className={`opt ${pick === j ? "sel" : ""} ${checked && j === s.a ? "yes" : checked && j === pick ? "no" : ""}`} aria-pressed={pick === j} disabled={checked} onClick={() => setPick(j)}>{t(o)}</button>)}</div>
          {checked && <p role="status" className={`note ${right ? "good" : "bad"}`}><b>{right ? t(["Ekdum sahi!", "Exactly right!"]) : t(["Arre nahi!", "Not quite!"])}</b> {t(s.why)}</p>}</>
      : s.k === "move" ? <Move move={s.move} reps={s.reps} tip={s.tip} lang={lang} onDone={() => next(s.reps)} />
      : <Hold name={s.name} secs={s.secs} tip={s.tip} lang={lang} onDone={() => next(10)} />}
    </div>
    {exercising ? <button className="pain" onClick={onPain}>{t(["Dard ho raha hai? Yahin ruk jao", "In pain? Stop here"])}</button>
      : s.k === "learn" ? <button className="btn" onClick={() => next(2)}>{t(["Samajh gaya", "Got it"])}</button>
      : !checked ? <button className="btn" disabled={pick === null} onClick={() => { setChecked(true); say(right ? "right" : "wrong", lang); if (!right) onHeart(-1); }}>{t(["Check karo", "Check"])}</button>
      : <button className="btn" onClick={() => next(right ? 5 : 0)}>{t(["Aage badho", "Continue"])}</button>}
  </main>;
}
