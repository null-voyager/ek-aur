"use client";
import { useEffect, useRef, useState } from "react";
import { MUSCLES, getMove } from "@/lib/moves";
import { currentStop, freshness, lengthOf, rebuild, swapStop, type Day, type Stop } from "@/lib/plan";
import { complete, needed, newTrail, nextPlanned, whereAmI, worked, type State } from "@/lib/state";
import { foodsFor } from "@/lib/foods";
import { goldOf, setsText } from "@/lib/grove";
import type { Key, T } from "@/lib/i18n";
import { wake } from "@/lib/voice";
import { Chips, Icon, Sheet, Stepper, Twice, useApp } from "./ui";

export const amount = (s: Stop, t: T) => (getMove(s.move)?.unit === "secs" ? t("seconds", { n: s.target }) : t("times", { n: s.target }));
/** Changes today's trail and keeps its date and its deal. */
export const reshape = (o: State, f: (d: Day) => Day): State => { if (!o.day) return o; const { date, deal } = o.day; return { ...o, day: { ...f(o.day), date, ...(deal ? { deal } : {}) } }; };

/** The stops live in the woods, so the woods decide where they are. */
export function Stops({ day, at, onPick }: { day: Day; at: number; onPick?: (i: number) => void }) {
  const { scene, t } = useApp(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const place = () => { const els = box.current?.children ?? [], near = Math.max(0, Math.min(1, 1 - (scene.v.zoom - 1) * 2.4)) * (1 - scene.v.wood); // close up they are gone, or their names would run through the words above
      for (let i = 0; i < els.length; i++) { const el = els[i] as HTMLElement, p = scene.stop(i), a = p.fade * near; el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; el.style.setProperty("--s", p.s.toFixed(3)); el.style.opacity = a.toFixed(2); el.style.visibility = a < 0.03 ? "hidden" : "visible"; } };
    place(); return scene.watch(place);
  }, [scene]);
  return <div className="stops" ref={box}>{day.stops.map((s, i) => {
    const did = s.did.length >= s.sets, secs = getMove(s.move)?.unit === "secs", name = t.move(s.move);
    return <button key={i} disabled={!onPick || i < at || did} className={`stop ${i % 2 ? "right" : ""} ${did ? "did" : i === at ? "now" : ""} ${s.oneMore && !did ? "gold" : ""}`} style={{ opacity: 0 }} onClick={() => onPick?.(i)} aria-label={t.list(name, amount(s, t), s.oneMore && t("one_more"), did && t("done"))}>
      <span className="disc">{did ? <Icon n="check" size={44} /> : <span>{s.target}{secs && <i>s</i>}</span>}</span>
      <span className="tag">{name}{s.oneMore && !did ? <em>{t("one_more")}</em> : s.warm && !did && !day.gentle && <small>{t("warm_up")}</small>}</span>
    </button>; })}</div>;
}

export function Trail() {
  const { s, up, t, L, today, scene, fly, go, talk, talking, sample, wide } = useApp();
  const here = whereAmI(s, today), day = here === "trail" && s.day?.date === today ? s.day : null, at = day ? Math.min(currentStop(day), day.stops.length - 1) : 0;
  const [pick, setPick] = useState<number | null>(null), [tune, setTune] = useState(false), [grow, setGrow] = useState(false), [room, setRoom] = useState(0), [words, setWords] = useState(0), mouth = useRef<HTMLSpanElement>(null), head = useRef<HTMLDivElement>(null), open = tune || pick !== null || grow;
  const ahead = day ? day.stops.length - 1 - at : 0, begun = !!day?.stops.some(x => x.did.length), over = !!day && currentStop(day) >= day.stops.length, camp = here === "rest" || here === "excused", done = here === "done", hint = here === "trail" && !begun && !s.met;
  useEffect(() => {
    if (done) scene.turn(); // you stand in your forest, and the new tree is right in front of you
    const away = open && !scene.low, lift = scene.low ? 0 : open ? -0.24 : here === "trail" ? room : done ? -0.03 : 0, bar = head.current, zoom = open ? 1 : scene.clear(words, ahead, lift);
    void scene.to({ ...(done ? { ...scene.facing(0), wood: 1 } : { p: scene.start + at, pan: 0, wood: 0 }), zoom, mid: 0, lift, sky: away || !bar ? -0.15 : scene.moonUnder(bar.offsetTop + bar.offsetHeight, lift), dim: 0, ...(scene.start ? {} : { flood: 0, planks: 0 }), camp: camp ? 1 : 0, grow: 1 }, open ? 700 : scene.start && scene.v.p < scene.start ? 2600 : 1200);
  }, [scene, wide, at, ahead, here, done, camp, open, room, words]);
  // the stop in front of you stays above the button, and above what Jugnu says beside it
  useEffect(() => { const m = mouth.current!, tip = m.querySelector<HTMLElement>(".bubble"), see = new ResizeObserver(() => { const top = m.getBoundingClientRect().top; setRoom(tip ? scene.above(top - 12 - tip.offsetHeight) : scene.above(top, 14)); }); if (tip) see.observe(tip); see.observe(document.body); return () => see.disconnect(); }, [scene, hint]);
  // Jugnu waits beside the trail, just ahead of the stop you're on, where no name ever is. On rest days by the fire, and later beside your new tree.
  useEffect(() => fly.sit(() => { if (camp) return scene.fire(); const q = done ? scene.tree(0) : null; if (q) return { x: q.x - q.side * q.h * (q.half + 0.05), y: q.y - q.h * 0.5 }; const p = scene.stop(at), k = p.s; return { x: p.x + (at % 2 ? -150 : 150) * k, y: p.y - 48 * k }; }), [fly, scene, at, done, camp]);
  const rest = t.list(...(day?.resting ?? []).slice(0, 2).map((m, i) => (i ? t.muscle(m).toLocaleLowerCase(L.code) : t.muscle(m)))), next = t("next_trail", { day: t.day(nextPlanned(s.days, today)) });
  const title = done ? t("done_today") : camp ? t("rest_day") : day?.gentle ? t("gentle") : t("minutes", { n: day ? lengthOf(day) : 0 }), sub = rest && !day?.gentle ? t("resting", { muscles: rest }) : "";
  // the trail begins below the words, however tall they are in your language
  useEffect(() => { const el = head.current!.nextElementSibling as HTMLElement, see = new ResizeObserver(() => setWords(el.offsetTop + el.offsetHeight)); see.observe(el); see.observe(el.parentElement!.firstElementChild!); return () => see.disconnect(); }, [title]);

  return <>
    {day && <Stops day={day} at={at} onPick={i => { wake(); setPick(i); }} />}
    <div className={`col ${open ? "away" : ""}`} inert={open || talking}>
      {sample && <div className="note">{sample.show && <button onClick={sample.show}>{t("sample")}</button>}{sample.miss && here === "trail" && !begun && <button onClick={sample.miss}>{t("miss_day")}</button>}{sample.leave && <button onClick={sample.leave}>{t("leave_sample")}</button>}</div>}
      <div className="head" ref={head}><button className="today" aria-label={`${t.day(today)}. ${t("settings")}`} onClick={() => go("settings")}><Icon n="tune" /><span>{t.day(today)}</span></button><button className="streak" onClick={() => go("forest")} aria-label={`${s.streak ? `${t("in_a_row", { n: s.streak })}. ` : ""}${t("my_forest")}`}><Icon n="tree" size={22} />{s.streak ? t("in_a_row", { n: s.streak }) : t("forest")}</button></div>
      {day ? <button className="plan" onClick={() => setTune(true)} aria-label={`${title}. ${sub ? `${sub}. ` : ""}${t("change_today")}`}><h1><span className="can">{title}<Icon n="down" size={22} /></span>{sub && <small>{sub}</small>}</h1></button>
        : <div className="plan"><h1>{title}<small>{next}</small></h1></div>}
      <div className="gap" />
      <div className="row">
        {over ? <button className="btn" onClick={() => go("finish")}>{t("finish")}</button>
          : here === "trail" ? <button className="btn" onClick={() => { wake(); go("walk"); }}>{begun ? t("keep_going") : t("start")}</button>
          : done ? <button className="btn quiet" onClick={() => go("forest")}>{t("my_forest")}</button>
          : <button className="btn quiet" onClick={() => up(o => ({ ...o, day: newTrail(o, today) }))}>{t("train_anyway")}</button>}
        <span className="mouth" ref={mouth}>{hint && <button className="bubble" onClick={talk}>{t("mic_tip")}</button>}<button className="round" aria-label={t("talk")} onClick={talk}><Icon n="mic" size={26} /></button></span>
      </div>
      {over ? <div className="link" /> : here !== "trail" ? <button className="link" onClick={() => setGrow(true)}>{t("leaves")}</button>
        : worked(day) ? <Twice label={t("enough")} sure={t("enough_sure")} onDo={() => go("finish")} />
        : needed(s, today) && !s.streak || day?.deal ? <div className="link" />
        : <button className="link" onClick={() => { wake(); if (needed(s, today)) go("court"); else up(o => ({ ...o, day: null })); }}>{t("not_today")}</button>}
    </div>
    {pick !== null && day?.stops[pick] && <StopSheet i={pick} onClose={() => setPick(null)} />}
    {tune && day && <TuneSheet onClose={() => setTune(false)} />}
    {grow && <Growing onClose={() => setGrow(false)} />}
  </>;
}

function StopSheet({ i, onClose }: { i: number; onClose: () => void }) {
  const { s, up, t, today } = useApp(), day = s.day!, stop = day.stops[i], m = getMove(stop.move)!, before = s.log.flatMap(l => l.stops.filter(x => x.move === stop.move && x.did.length)).at(-1);
  const facts = t.list(stop.sets > 1 && t("sets", { n: stop.sets }), amount(stop, t)), more = stop.oneMore && t(stop.up ? "step_up" : stop.last ? "one_more_than" : "one_more");
  return <Sheet label={t.move(stop.move)} onClose={onClose}>{close => <>
    <div><h2>{t.move(stop.move)}</h2><p className="sub">{facts}{more && <><br /><span className="goldw">{more}</span></>}</p></div>
    <p className="cue">{t.cue(stop.move)}</p>
    {stop.kg !== undefined && <Weight i={i} />}
    {before && !stop.warm && <p className="sub">{t("last_time", { x: t.list(`\u2066${setsText(before.did)}${m.unit === "secs" ? " s" : ""}\u2069`, before.kg !== undefined && t("kg", { n: before.kg })) })}</p>}
    <div className="row">{!stop.did.length && <button className="btn quiet" onClick={() => up(o => reshape(o, d => swapStop(d, i, o.log, today)))}><Icon n="swap" size={22} />{t("swap")}</button>}<button className="btn" onClick={close}>{t("done_change")}</button></div>
  </>}</Sheet>;
}

export function Weight({ i }: { i: number }) {
  const { s, up, t } = useApp(), stop = s.day!.stops[i], step = getMove(stop.move)?.step ?? 2.5;
  return <Stepper label={t.move(stop.move)} value={stop.kg ?? 0} unit={t("kg", { n: "" }).trim()} step={step} min={step} onChange={kg => up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, kg } : x)) })))} />;
}

function TuneSheet({ onClose }: { onClose: () => void }) {
  const { s, up, t, today } = useApp(), day = s.day!, change = (x: Partial<Pick<Day, "place" | "minutes" | "avoid">>) => up(o => reshape(o, d => rebuild(d, x, o.log, today)));
  const times = day.place === "gym" ? [20, 30, 45, 60] : [5, 10, 15, 20, 30], usual = { gym: 45, home: 15 };
  return <Sheet label={t("change_today")} onClose={onClose}>{close => <>
    <h2>{t("change_today")}</h2>
    <div><h3>{t("how_long")}</h3><Chips label={t("how_long")} of={(times.includes(day.minutes) ? times : [...times, day.minutes].sort((a, b) => a - b)).map(n => [n, String(n)])} on={[day.minutes]} onPick={minutes => change({ minutes })} /></div>
    <div><h3>{t("sore")}</h3><Chips label={t("sore")} of={MUSCLES.map(m => [m, t(`mu_${m}` as Key)])} on={day.avoid} onPick={m => change({ avoid: day.avoid.includes(m) ? day.avoid.filter(x => x !== m) : [...day.avoid, m] })} /></div>
    <div><h3>{t("where")}</h3><Chips label={t("where")} of={[["gym", t("gym")], ["home", t("home")]]} on={[day.place]} onPick={place => place !== day.place && change({ place, minutes: usual[place] })} /></div>
    <div className="row"><button className="btn" onClick={close}>{t("done_change")}</button></div>
  </>}</Sheet>;
}

/** Five leaves. Green ones have grown back. */
function Sprig({ full }: { full: number }) {
  const on = Math.round(full / 20), leaf = "M0 0C5-1.5 10-6.5 11-13C4-12.5-1-7.5 0 0Z";
  return <svg width="56" height="50" viewBox="0 0 56 50" aria-hidden="true"><path d="M28 48C27.4 38 28 28 28 15" stroke="#7d8c72" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    {[[28, 42, 1], [28, 36, -1], [28, 28, 1], [28, 23, -1], [28, 15, 0]].map(([x, y, side], i) => <path key={i} d={leaf} transform={`translate(${x} ${y}) ${side ? `scale(${side * 1.22} 1.22) rotate(14)` : "rotate(-40) scale(1.15)"}`} fill={i < on ? "var(--leaf)" : "#4b575a"} />)}</svg>;
}
/** Which muscles are ready again. */
function Growing({ onClose }: { onClose: () => void }) {
  const { s, t, today } = useApp(), ready = freshness(s.log, today);
  return <Sheet label={t("leaves")} onClose={onClose}><div><h2>{t("leaves")}</h2><p className="sub">{t("leaves_sub")}</p></div>
    <ul className="sprigs">{MUSCLES.map(m => <li className="sprig" key={m}><Sprig full={ready[m]} />{t(`mu_${m}` as Key)}<span className="hush">{t.comma}{Math.round(ready[m] / 20)}/5</span></li>)}</ul></Sheet>;
}

/** The trail is finished: the workout is written down, and a tree grows. */
export function Finish() {
  const { s, up, t, today, scene, fly, go, say, wide } = useApp(), [foods] = useState(() => foodsFor(s.facts.map(f => f.en), today)), begun = useRef(false), saved = !s.day, gold = saved ? goldOf(s.log) : null;
  useEffect(() => { up(complete); }, [up]);
  useEffect(() => {
    if (!saved || begun.current) return; begun.current = true;
    void (async () => { scene.turn(); scene.set({ grow: 0 }); await scene.to({ ...scene.facing(0), wood: 1, zoom: 1, mid: 0, lift: scene.low ? 0 : -0.135, sky: -0.15, dim: 0, flood: 0, planks: 0, camp: 0 }, 1500); void say("v_done"); fly.sparkle(24); await scene.to({ grow: 1 }, 1800, "spring"); fly.sparkle(24); })();
  }, [saved, scene, fly, say]);
  useEffect(() => { if (begun.current) void scene.to({ ...scene.facing(0), lift: scene.low ? 0 : -0.135 }, 400); }, [scene, wide]); // the phone was turned
  // Jugnu circles the new tree while it grows, then rests beside it.
  useEffect(() => { const t0 = performance.now(); return fly.sit(() => { const q = scene.tree(0); if (!saved || !q) return null; const full = q.h / Math.max(0.05, scene.v.grow), a = (performance.now() - t0) / 1000, w = Math.max(0, 1 - a / 5); return { x: q.x + Math.cos(a * 2.6) * full * 0.36 * w - q.side * full * (q.half + 0.05) * (1 - w), y: q.y - q.h * Math.min(0.5, 0.1 + a / 9) + Math.sin(a * 2.6) * full * 0.08 * w }; }, { size: 1.25 }); }, [fly, scene, saved]);
  return <div className="col shade">
    <div className="ctr proud"><h1 className="logo">{t("in_a_row", { n: s.streak })}</h1><p className="sub">{t("new_tree")}</p>{gold && <p className="goldw">{t.move(gold.move)}: {t(gold.key)}</p>}</div>
    <div className="gap" />
    <div className="foods"><h2>{t("eat_now")}</h2>{foods.map(f => <div className="food" key={f.id}><span>{t.food(f.id)}</span><small>{t("protein", { n: f.protein })}</small></div>)}</div>
    <div className="row" style={{ marginTop: 16 }}><button className="btn" onClick={() => go("forest")}>{t("my_forest")}</button></div>
    <button className="link" onClick={() => go("trail")}>{t("next_trail", { day: t.day(nextPlanned(s.days, today)) })}</button>
  </div>;
}
