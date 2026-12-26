"use client";
import { useEffect, useRef, useState } from "react";
import { newTrail } from "@/lib/state";
import { wake } from "@/lib/voice";
import { DayPicker, Icon, LangList, TrackPicker, useApp, useBack } from "./ui";

/** Three questions: your language, your track, your days. Then the first trail. */
export function Welcome({ onSample }: { onSample: () => void }) {
  const { s, up, t, L, today, scene, fly, go, wide } = useApp(), [step, setStep] = useState(0), words = useRef<HTMLDivElement>(null);
  useBack(() => setStep(step - 1), step > 0);
  // the trail begins where the words end, however long they are in your language
  useEffect(() => { const el = words.current!, see = new ResizeObserver(() => void scene.to({ p: step * 0.5, zoom: 1, mid: 0, lift: scene.under(el.offsetTop + el.offsetHeight), sky: step ? scene.moonHigh() : -0.15, pan: 0, wood: 0, dim: 0, flood: 0, camp: 0, grow: 1 }, 1500)); see.observe(el); return () => see.disconnect(); }, [scene, step, wide]);
  // Jugnu waits by the name first, and then leads the way down the trail.
  useEffect(() => fly.sit(() => { if (!step) return { x: scene.W / 2 + (scene.low ? scene.W / 2 - 84 : Math.min(scene.W / 2, 240) - 62) * (L.rtl ? -1 : 1), y: scene.low ? 52 : 74 }; const p = scene.place(step === 1 ? 1.5 : 2.5); return { x: p.x + 34 * p.s, y: p.y - 40 * p.s }; }, { size: 1.5 }), [fly, scene, step, L.rtl]);
  const start = () => { wake(); up(o => ({ ...o, lang: L.code, began: today, day: newTrail(o, today) })); go("trail"); };
  return <div className="col" key={step}>
    <div className="top">{step ? <button className="bare" aria-label={t("back")} onClick={() => setStep(step - 1)}><Icon n="back" /></button> : <span />}</div>
    <div ref={words} className="ask">{step === 0 && <p className="logo" lang="en">Ek Aur</p>}<h1 style={step === 0 ? { fontSize: 21, fontWeight: 600, marginTop: 6, color: "var(--bark)" } : undefined}>{t(step === 0 ? "hello" : step === 1 ? "where" : "which_days")}</h1>{step === 2 && <p className="sub" style={{ marginTop: 8 }}>{t("days_sub")}</p>}</div>
    <div className="gap" style={{ minHeight: step === 0 ? "11vh" : 0 }} />
    <div className="pick" style={step === 0 ? { maxHeight: "70%" } : undefined}>
      {step === 0 && <LangList value={L.code} onPick={lang => up(o => ({ ...o, lang }))} />}
      {step === 1 && <TrackPicker value={s.place} onPick={place => up(o => ({ ...o, place }))} />}
      {step === 2 && <DayPicker value={s.days} onChange={days => up(o => ({ ...o, days }))} />}
      <div className="row">{step < 2 ? <button className="btn" onClick={() => { wake(); if (!s.lang) up(o => ({ ...o, lang: L.code })); setStep(step + 1); }}>{t("next")}</button> : <button className="btn" onClick={start}>{t("first_trail")}</button>}</div>
      {step === 0 && <button className="link" style={{ marginTop: -10 }} onClick={() => { wake(); onSample(); }}>{t("sample")}</button>}
    </div>
  </div>;
}
