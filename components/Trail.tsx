"use client";
import { useEffect, useRef, useState } from "react";
import { MUSCLES, getMove } from "@/lib/moves";
import { currentStop, rebuild, swapStop, type Day, type Stop } from "@/lib/plan";
import { finish, logOf, nextPlanned, settle, whereAmI, type State } from "@/lib/state";
import { foodsFor } from "@/lib/foods";
import type { Key, T } from "@/lib/i18n";
import { wake } from "@/lib/voice";
import { newTrail } from "./App";
import { Chips, Icon, Sheet, Stepper, useApp } from "./ui";

export const amount = (s: Stop, t: T) => (getMove(s.move)?.unit === "secs" ? t("seconds", { n: s.target }) : t("times", { n: s.target }));
/** Changes today's trail and keeps its date and its deal. */
export const reshape = (o: State, f: (d: Day) => Day): State => { if (!o.day) return o; const { date, deal } = o.day; return { ...o, day: { ...f(o.day), date, ...(deal ? { deal } : {}) } }; };

/** The stops live in the woods, so the woods decide where they are. */
export function Stops({ day, at, onPick }: { day: Day; at: number; onPick?: (i: number) => void }) {
  const { scene, t } = useApp(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const place = () => { const els = box.current?.children ?? [], near = Math.max(0, 1 - (scene.v.zoom - 1) * 0.9);
      for (let i = 0; i < els.length; i++) { const el = els[i] as HTMLElement, p = scene.stop(i), a = p.fade * near; el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; el.style.setProperty("--s", p.s.toFixed(3)); el.style.opacity = a.toFixed(2); el.style.visibility = a < 0.03 ? "hidden" : "visible"; } };
    place(); return scene.watch(place);
  }, [scene]);
  return <div className="stops" ref={box}>{day.stops.map((s, i) => {
    const did = s.did.length >= s.sets, secs = getMove(s.move)?.unit === "secs", name = t.move(s.move);
    return <button key={i} disabled={!onPick || i < at} className={`stop ${i % 2 ? "right" : ""} ${did ? "did" : i === at ? "now" : ""} ${s.oneMore && !did ? "gold" : ""}`} style={{ opacity: 0 }} onClick={() => onPick?.(i)} aria-label={`${name}, ${amount(s, t)}${s.oneMore ? `, ${t("one_more")}` : ""}`}>
      <span className="disc">{did ? <Icon n="check" size={44} /> : <span>{s.target}{secs && <i>s</i>}</span>}</span>
      <span className="tag">{name}{s.oneMore && !did && <em>{t("one_more")}</em>}</span>
    </button>; })}</div>;
}

export function Trail() {
  const { s, up, t, L, today, scene, fly, go, talk, sample } = useApp();
  const here = whereAmI(s, today), day = here === "trail" && s.day?.date === today ? s.day : null, at = day ? Math.min(currentStop(day), day.stops.length - 1) : 0;
  const [pick, setPick] = useState<number | null>(null), [tune, setTune] = useState(false), open = tune || pick !== null;
  const begun = !!day?.stops.some(x => x.did.length), worked = !!day?.stops.some(x => !x.warm && x.did.length), camp = here === "rest" || here === "excused";
  useEffect(() => { void scene.to({ p: scene.start + at, zoom: 1, mid: here === "done" ? 1 : 0, lift: open ? -0.24 : 0, dim: 0, ...(scene.start ? {} : { flood: 0, planks: 0 }), camp: camp ? 1 : 0, grow: here === "done" ? 1 : 0 }, open ? 700 : scene.start && scene.v.p < scene.start ? 2600 : 1200); }, [scene, at, here, camp, open]);
  // Jugnu waits above the stop you're on, by the fire on rest days, or at the top of your new tree.
  useEffect(() => fly.sit(() => { const p = scene.stop(at), k = p.s; return camp ? { x: scene.cx - scene.U * 0.02, y: scene.H * 0.6 } : here === "done" ? { x: p.x + 74 * k, y: p.y - 196 * k } : { x: p.x + (at % 2 ? -58 : 58) * k, y: p.y - 62 * k }; }), [fly, scene, at, here, camp]);
  const rest = (day?.resting ?? []).slice(0, 2).map((m, i) => (i ? t.muscle(m).toLocaleLowerCase(L.code) : t.muscle(m))).join(", "), next = t("next_trail", { day: t.day(nextPlanned(s.days, today)) });
  const title = here === "done" ? t("done_today") : camp ? t("rest_day") : day?.gentle ? t("gentle") : t("minutes", { n: day?.minutes ?? 0 });

  return <>
    {day && <Stops day={day} at={at} onPick={i => { wake(); setPick(i); }} />}
    <div className={`col ${open ? "away" : ""}`}>
      {sample && <div className="note">{sample.show && <button onClick={sample.show}>{t("sample")}</button>}{sample.miss && here === "trail" && !begun && <button onClick={sample.miss}>{t("miss_day")}</button>}{sample.leave && <button onClick={sample.leave}>{t("leave_sample")}</button>}</div>}
      <div className="head"><span>{t.day(today)}</span><button className="streak" onClick={() => go("forest")} aria-label={`${t("in_a_row", { n: s.streak })}. ${t("my_forest")}`}><Icon n="tree" size={22} />{s.streak ? t("in_a_row", { n: s.streak }) : t("my_forest")}</button></div>
      {day ? <button className="plan" onClick={() => setTune(true)} aria-label={`${title}. ${rest ? t("resting", { muscles: rest }) : ""} ${t("change_today")}`}><Head title={title} sub={rest && !day.gentle ? t("resting", { muscles: rest }) : ""} /><Icon n="tune" size={24} /></button>
        : <div className="plan"><Head title={title} sub={next} /></div>}
      <div className="gap" />
      <div className="row">
        {here === "trail" ? <button className="btn" onClick={() => { wake(); go("walk"); }}>{begun ? t("keep_going") : t("start")}</button>
          : here === "done" ? <button className="btn quiet" onClick={() => go("forest")}>{t("my_forest")}</button>
          : <button className="btn quiet" onClick={() => up(o => ({ ...o, day: newTrail(o, today) }))}>{t("train_anyway")}</button>}
        <button className="round" aria-label={t("talk")} onClick={talk}><Icon n="mic" size={26} /></button>
      </div>
      {here === "trail" && worked ? <button className="link" onClick={() => go("finish")}>{t("enough")}</button>
        : here === "trail" && s.streak > 0 && !s.day?.deal ? <button className="link" onClick={() => { wake(); go("court"); }}>{t("not_today")}</button> : <div className="link" />}
    </div>
    {pick !== null && day?.stops[pick] && <StopSheet i={pick} onClose={() => setPick(null)} />}
    {tune && day && <TuneSheet onClose={() => setTune(false)} />}
  </>;
}
const Head = ({ title, sub }: { title: string; sub: string }) => <h1>{title}{sub && <span>{sub}</span>}</h1>;

function StopSheet({ i, onClose }: { i: number; onClose: () => void }) {
  const { s, up, t, today } = useApp(), day = s.day!, stop = day.stops[i], m = getMove(stop.move)!;
  const facts = [stop.sets > 1 && t("sets", { n: stop.sets }), amount(stop, t), stop.oneMore && t(stop.up ? "step_up" : stop.last ? "one_more_than" : "one_more")].filter(Boolean).join(", ");
  return <Sheet label={t.move(stop.move)} onClose={onClose}>{close => <>
    <div><h2>{t.move(stop.move)}</h2><p className="sub">{facts}</p></div>
    <p className="cue">{t.cue(stop.move)}</p>
    {stop.kg !== undefined && <Weight i={i} />}
    <div className="row">{!stop.did.length && <button className="btn quiet" onClick={() => up(o => reshape(o, d => swapStop(d, i, o.log, today)))}><Icon n="swap" size={22} />{t("swap")}</button>}<button className="btn" onClick={close}>{t("done_change")}</button></div>
  </>}</Sheet>;
}

export function Weight({ i }: { i: number }) {
  const { s, up, t } = useApp(), stop = s.day!.stops[i], step = getMove(stop.move)?.step ?? 2.5;
  return <Stepper label={t.move(stop.move)} value={stop.kg ?? 0} unit={t("kg", { n: "" }).trim()} step={step} min={step} onChange={kg => up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, kg } : x)) })))} />;
}

function TuneSheet({ onClose }: { onClose: () => void }) {
  const { s, up, t, today } = useApp(), day = s.day!, change = (x: Partial<Pick<Day, "place" | "minutes" | "avoid">>) => up(o => reshape(o, d => rebuild(d, x, o.log, today)));
  const times = day.place === "gym" ? [20, 30, 45, 60] : [5, 10, 15, 20, 30];
  return <Sheet label={t("change_today")} onClose={onClose}>{close => <>
    <h2>{t("change_today")}</h2>
    <div><h3>{t("how_long")}</h3><Chips label={t("how_long")} of={times.map(n => [n, String(n)])} on={[day.minutes]} onPick={minutes => change({ minutes })} /></div>
    <div><h3>{t("sore")}</h3><Chips label={t("sore")} of={MUSCLES.map(m => [m, t(`mu_${m}` as Key)])} on={day.avoid} onPick={m => change({ avoid: day.avoid.includes(m) ? day.avoid.filter(x => x !== m) : [...day.avoid, m] })} /></div>
    <div><h3>{t("where")}</h3><Chips label={t("where")} of={[["gym", t("gym")], ["home", t("home")]]} on={[day.place]} onPick={place => place !== day.place && change({ place, minutes: place === "gym" ? 45 : 15 })} /></div>
    <div className="row"><button className="btn" onClick={close}>{t("done_change")}</button></div>
  </>}</Sheet>;
}

/** The trail is finished: the workout is written down, and a tree grows. */
export function Finish() {
  const { s, up, t, today, scene, fly, go, say } = useApp(), [foods] = useState(() => foodsFor(s.facts.map(f => f.en), today)), started = useRef(false);
  useEffect(() => {
    if (started.current) return; started.current = true;
    scene.tall = s.day?.place !== "home"; up(o => { if (!o.day) return o; const { deal } = o.day, log = logOf(o.day); return finish(deal ? settle(o, { days: [today], on: today, result: "paid", ...deal }) : o, log); });
    void (async () => { scene.set({ grow: 0 }); await scene.to({ zoom: 1, mid: 1, lift: -0.2, dim: 0, flood: 0 }, 1000); void say("v_done"); fly.sparkle(24); await scene.to({ grow: 1 }, 1700, "spring"); fly.sparkle(24); })();
  }, []);
  // Jugnu circles the new tree while it grows, then rests at the top.
  useEffect(() => { const t0 = performance.now(); return fly.sit(() => { const p = scene.place(scene.v.p), k = p.s, a = (performance.now() - t0) / 1000, w = Math.max(0, 1 - a / 4.6), h = 216 * k * scene.v.grow; return { x: p.x + Math.cos(a * 2.6) * 96 * k * w + 26 * k * (1 - w), y: p.y + 20 * k - h * Math.min(1, 0.25 + a / 5) + Math.sin(a * 2.6) * 22 * k * w }; }, { size: 1.25 }); }, [fly, scene]);
  return <div className="col">
    <div className="ctr" style={{ marginTop: "4vh" }}><p className="logo">{t("in_a_row", { n: s.streak })}</p><p className="sub">{t("new_tree")}</p></div>
    <div className="gap" />
    <div className="foods"><h3>{t("eat_now")}</h3>{foods.map(f => <div className="food" key={f.id}><span>{t.food(f.id)}</span><small>{t("protein", { n: f.protein })}</small></div>)}</div>
    <div className="row" style={{ marginTop: 16 }}><button className="btn" onClick={() => go("forest")}>{t("my_forest")}</button></div>
    <button className="link" onClick={() => go("trail")}>{t("next_trail", { day: t.day(nextPlanned(s.days, today)) })}</button>
  </div>;
}
