"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { oldExcuses } from "@/lib/court";
import { canInstall, install, watchInstall } from "@/lib/install";
import { fresh, setDays, setPlace, type Case } from "@/lib/state";
import { Tape } from "./Court";
import { DayPicker, Facts, Icon, LangList, Page, Sheet, TrackPicker, useApp } from "./ui";

/** Everything you can change, and what the app knows about you. */
export function Settings() {
  const { s, up, t, L, today, go } = useApp(), [langs, setLangs] = useState(false), [sure, setSure] = useState(false), offer = useSyncExternalStore(watchInstall, canInstall, () => false);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 4000); return () => clearTimeout(id); }, [sure]);
  return <Page title={t("settings")} back="trail">
    <section><h2>{t("track")}</h2><TrackPicker value={s.place} onPick={place => up(o => (place === o.place ? o : setPlace(o, place, today)))} /></section>
    <section><h2>{t("train_days")}</h2><DayPicker value={s.days} onChange={days => up(o => setDays(o, days, today))} /><p className="sub fine">{t("days_sub")}</p></section>
    <section><div className="rows">
      <button className="item" onClick={() => setLangs(true)}><span><b>{t("language")}</b><small>{L.name}{L.name !== L.en && <>, <span lang="en" dir="ltr">{L.en}</span></>}</small></span><Icon n="next" /></button>
      <button className="item" role="switch" aria-checked={!s.quiet} onClick={() => up(o => ({ ...o, quiet: !o.quiet }))}><span><b>{t("sound")}</b></span><i className="switch" /></button>
      <button className="item" onClick={() => go("cases")}><span><b>{t("cases")}</b></span><Icon n="next" /></button>
      {offer && <button className="item" onClick={install}><span><b>{t("install")}</b></span><Icon n="plus" /></button>}
    </div>{!L.voice && <p className="sub fine">{t("screen_only")}</p>}</section>
    {s.facts.length > 0 && <section><h2>{t("remembers")}</h2><Facts /></section>}
    <section className="end"><p className="sub fine">{t("kept_here")}</p>
      <button className={`link ${sure ? "sure" : ""}`} onClick={() => { if (!sure) return setSure(true); up(() => ({ ...fresh(), lang: s.lang })); go("trail"); }}>{t(sure ? "erase_sure" : "erase")}</button></section>
    {langs && <Sheet label={t("pick_language")} className="tall" onClose={() => setLangs(false)}>{close => <><h2>{t("pick_language")}</h2><LangList value={L.code} onPick={lang => { up(o => ({ ...o, lang })); close(); }} /></>}</Sheet>}
  </Page>;
}

/** What the court heard, and how it ended. */
export function Cases() {
  const { s, t, today } = useApp(), [tape, setTape] = useState<Case | null>(null), old = oldExcuses(s.cases), list = s.cases.slice().reverse();
  const end = (c: Case) => t(c.result === "dismissed" ? "excused" : c.result === "lost" ? "lost" : c.days.includes(c.on) ? "paid_short" : "paid");
  return <Page title={t("cases")} back="settings">
    {!list.length ? <p className="cue">{t("no_cases")}</p> : <ul className="rows">{list.map((c, i) => <li className="item" key={list.length - i}>
      <span><b>{c.text ? `“${c.text}”` : t("private")}</b><small>{t.date(c.on, today)}, {end(c)}</small></span>
      {c.audio && old.includes(c) && <button className="round tiny" aria-label={`${t("play_old")}, ${t.date(c.on, today)}`} onClick={() => setTape(c)}><Icon n="play" /></button>}</li>)}</ul>}
    {tape && <Sheet label={t("play_old")} onClose={() => setTape(null)}><h2>{t.date(tape.on, today)}</h2><Tape c={tape} /></Sheet>}
  </Page>;
}
