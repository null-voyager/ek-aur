"use client";
import { useEffect, useRef, useState } from "react";
import { hearing, type Heard, type Said } from "@/lib/ask";
import { oldExcuses } from "@/lib/court";
import type { Key } from "@/lib/i18n";
import { makeDay } from "@/lib/plan";
import { PLANKS } from "@/lib/scene";
import { curl, longWord } from "@/lib/scripts";
import { openCase, settle, type Case } from "@/lib/state";
import { hush, knock, outline, play, speaking, wake } from "@/lib/voice";
import { Speak } from "./Speak";
import { BEAT } from "./Walk";
import { Icon, Quote, Seat, Smooth, Twice, useApp, useAwake } from "./ui";

type Step = "call" | "think" | "scene" | "verdict" | "bridge" | "across";
/** Adalat. Nothing breaks until you've been heard. */
export function Court() {
  const { s, up, t, L, today, scene, fly, go, say, wide } = useApp(), alive = useRef(true), hurry = useRef<(() => void) | null>(null), roll = useRef<HTMLDivElement>(null);
  const [missed] = useState(() => openCase(s, today)?.days ?? null), early = !missed, days = missed ?? [today], [streak] = useState(s.streak), [old] = useState(() => oldExcuses(s.cases).slice(0, 4));
  const [step, setStep] = useState<Step>("call"), [h, setH] = useState<Heard | null>(null), [mine, setMine] = useState<string | undefined>(), [shown, setShown] = useState(0), [note, setNote] = useState<Key | null>(null), [local, setLocal] = useState(false), [n, setN] = useState(0), [paused, setPaused] = useState(false), held = useRef(false), over = useRef(false);
  const leave = async (result: Case["result"]) => { if (over.current) return; over.current = true; close(result); if (!early) await scene.to({ flood: 0 }, 1300); go("trail"); }; // one case ends once, however often you tap
  useAwake(step === "bridge");
  const again = h?.match != null ? old[h.match] : undefined;

  useEffect(() => { alive.current = true; if (!early) void say("v_summons"); return () => { alive.current = false; hush(); fly.mood = "rest"; fly.level = 0; }; }, [early, fly, say]);
  useEffect(() => {
    if (!early) scene.start = 0; const lift = (x: number) => (scene.low ? 0 : x);
    if (step === "bridge" || step === "across") void scene.to({ p: 0, zoom: 1.85, mid: 0.8, pan: 0, wood: 0, lift: lift(0.05), sky: -0.15, dim: 0, flood: 1, camp: 0, grow: 1 }, 1100);
    else void scene.to(early ? { zoom: 1, mid: 0, pan: 0, wood: 0, lift: lift(-0.3), sky: -0.15, dim: 0.2, camp: 0, grow: 1 } : { p: 0, zoom: 1.12, mid: 0.5, pan: 0, wood: 0, lift: lift(-0.2), sky: -0.15, dim: 0, flood: 1, camp: 0, grow: 1 }, 1500);
  }, [scene, early, step, wide]);
  useEffect(() => { roll.current?.scrollTo({ top: 1e5, behavior: "smooth" }); }, [shown, step]);

  const tell = async (said: Said & { url?: string }) => {
    wake(); setNote(null); setStep("think"); setMine(said.url); fly.mood = "think";
    const a = await hearing(said, { lang: L.code, streak, early, cases: s.cases, when: old.map(c => t.date(c.on).replace("\u00a0", " ")) }, t, local); if (!alive.current) return; fly.mood = "rest";
    if ("error" in a) { setNote(a.error); if (a.error !== "unheard") setLocal(true); setStep("call"); return; } // our own rules can hear a typed case when the server can't
    setH(a); setShown(0); setStep("scene"); await pauseFor(900);
    for (let i = 0; i < a.lines.length; i++) {
      if (!alive.current) return; let next = false; const l = a.lines[i], long = 900 + l.text.length * 48; setShown(i + 1); if (l.who === "jugnu") fly.sparkle(12); if (l.who === "judge") knock(true);
      const speak = async () => { let raf = 0; if (l.who === "jugnu") { fly.mood = "talk"; const g = () => { fly.level = speaking(); raf = requestAnimationFrame(g); }; g(); }
        const ok = l.voice ? await (/^data:/.test(l.voice) ? play(l.voice) : say(l.voice)) : false; cancelAnimationFrame(raf); fly.mood = "rest"; fly.level = 0; if (!ok) await pauseFor(long);
        if (l.who === "other" && a.match !== null && old[a.match]?.audio && !next) { await play(old[a.match].audio); await pauseFor(300); } };
      await Promise.race([speak(), new Promise<void>(r => { hurry.current = () => { next = true; hush(); r(); }; })]); // a tap goes on to the next line
    }
    hurry.current = null; if (alive.current) { await pauseFor(500); setStep("verdict"); }
  };
  const close = (result: Case["result"]) => up(o => { const x = settle(o, { days, on: today, result, text: h?.heard ?? "", ...(mine ? { audio: mine } : {}), ...(h?.health ? { health: true } : {}) }); return early ? { ...x, day: null } : x; });
  const takeDeal = () => {
    if (over.current) return; wake(); if (!early) { setN(0); setStep("bridge"); return; }
    over.current = true; up(o => ({ ...o, day: { ...makeDay({ place: "home", minutes: 5, avoid: o.day?.avoid, log: o.log, today }), date: today, deal: { text: h?.heard ?? "", ...(mine ? { audio: mine } : {}) } } })); go("walk");
  };

  // Twenty squats, twenty planks.
  useEffect(() => {
    if (step !== "bridge") return; let raf = 0, prev = performance.now(), run = -1800, did = 0; held.current = false; scene.set({ planks: 0 });
    const lay = (k: number, ms: number) => { did = k; setN(k); void scene.to({ planks: k }, ms, "out"); knock(true); };
    const done = () => { cancelAnimationFrame(raf); hurry.current = null; fly.sparkle(24); setTimeout(() => { if (!alive.current) return; close("paid"); setStep("across"); void say("v_crossed"); }, 900); };
    hurry.current = () => { cancelAnimationFrame(raf); hurry.current = null; const id = setInterval(() => { lay(did + 1, 160); if (did >= PLANKS) { clearInterval(id); done(); } }, 85); };
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = Math.min(100, now - prev); prev = now; if (held.current) return; run += dt; const k = Math.min(PLANKS, Math.floor(run / BEAT)); if (k > did) { lay(k, 420); void say(`n${k}`, 1.05); if (k >= PLANKS) done(); } };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [step]);
  useEffect(() => { if (step !== "bridge" && step !== "across") return; return fly.sit(() => { const p = scene.plank(step === "across" ? PLANKS + 3 : scene.v.planks); return { x: p.x, y: p.y - 34 * p.s }; }); }, [step, fly, scene]);

  if (step === "bridge" || step === "across") return <div className="col shade">
    <div className="ctr" style={{ marginTop: "2vh" }}>{step === "bridge" ? <><p className="big tick" key={n} role="timer">{n}</p><p className="sub">{paused ? t("paused") : t("bridge")}</p></> : <><p className={`logo ${longWord(t("crossed")) ? "long" : ""}`}>{t("crossed")}</p><p className="sub">{t("still", { n: streak })}</p></>}</div>
    <div className="gap" />
    {step === "bridge" ? <div className="row"><button className="btn quiet" onClick={() => hurry.current?.()}>{t("done")}</button><button className="round" aria-label={t(paused ? "keep_going" : "paused")} onClick={() => { held.current = !held.current; setPaused(held.current); }}><Icon n={paused ? "play" : "pause"} size={26} /></button></div>
      : <div className="row"><button className="btn" onClick={() => { scene.start = 2; go("trail"); }}>{t("walk_on")}</button></div>}
    <div className="link" />
  </div>;

  const judge = h?.lines.find(l => l.who === "judge"), who: Record<"other" | "jugnu" | "judge", string> = { other: t("other_side"), jugnu: t("for_you"), judge: t("judge") };
  return <div className="col">
    {early ? <div className="top"><button className="bare" aria-label={t("back")} onClick={() => go("trail")}><Icon n="back" /></button></div> : <div className="news"><h1>{t("washed_out")}</h1><p className="sub">{days.length > 1 ? t("you_missed_n", { n: days.length }) : t("you_missed", { day: t.day(days[0]) })}</p></div>}
    <div className="gap" />
    <Smooth className="court" onClick={() => { if (step === "scene") hurry.current?.(); }}>
      {step === "call" && <>
        <div><h1>{t(early ? "early" : "summons")}</h1><p className="sub" style={{ marginTop: 6 }}>{early ? t("early_sub") : t("unbroken", { n: streak })}</p></div>
        {note && <p className="cue" role="alert">{t(note)}</p>}
        <div className="chips">{((early ? ["ex_rain_now", "ex_fever_now"] : ["ex_rain", "ex_fever"]) as Key[]).map(k => <button className="chip" key={k} onClick={() => void tell({ text: t(k) })}>{t(k)}</button>)}</div>
        <Speak key={local ? "typed" : "mic"} onSaid={x => void tell(x)} busy={false} berry hint={t("tell_court")} typing={local} />
      </>}
      {step === "think" && <div className="mid" style={{ minHeight: 260 }}><Seat size={1.6} /><p className="reply sub" style={{ marginTop: 40 }}>{t("thinking")}</p></div>}
      {step === "scene" && h && <div className="scroll" ref={roll} aria-live="polite">
        {!h.health && h.heard && <div className={`line ${shown > 0 ? "old" : ""}`}><small>{t("you")}</small><p><Quote>{h.heard}</Quote></p></div>}
        {h.lines.slice(0, shown).map((l, i) => <div key={l.who} className={`line ${l.who} ${longWord(l.text) ? "long" : ""} ${i < shown - 1 ? "old" : ""}`}><small>{who[l.who]}{l.who === "jugnu" && i === shown - 1 && <Seat size={0.8} className="beside" />}</small><p>{curl(l.text)}</p>{l.who === "other" && again && <Tape c={again} />}</div>)}
      </div>}
      {step === "verdict" && h && judge && <>
        <div className="scroll"><div className={`line judge ${longWord(judge.text) ? "long" : ""}`}><small>{who.judge}</small><p>{curl(judge.text)}</p></div>
          {h.verdict === "dismissed" ? <p className="cue">{t("still", { n: streak })}{h.health && <small className="sub">{t("see_doctor")}</small>}</p> : <p className="cue">{t(early ? "deal_short" : "deal_squats")}</p>}</div>
        {h.verdict === "dismissed" ? <div className="row"><button className="btn" onClick={() => void leave("dismissed")}>{t("thanks")}</button></div>
          : <div><div className="row"><button className="btn" onClick={takeDeal}>{t("take_deal")}</button></div>
            <div className="ctr">{early ? <button className="link" onClick={() => go("trail")}>{t("go_after_all")}</button> : <Twice label={t("no_deal")} sure={t("no_deal_sure")} onDo={() => void leave("lost")} />}</div></div>}
      </>}
    </Smooth>
  </div>;
}
const pauseFor = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** An old excuse, in your own voice. */
export function Tape({ c }: { c: Case }) {
  const { t, today } = useApp(), [bars, setBars] = useState<number[]>([]), [at, setAt] = useState(0);
  useEffect(() => { let on = true; if (c.audio) void outline(c.audio).then(b => on && setBars(b)); return () => { on = false; }; }, [c.audio]);
  const start = async () => { if (!c.audio) return; let raf = 0; const t0 = performance.now(), run = () => { setAt((performance.now() - t0) / 90); raf = requestAnimationFrame(run); }; run(); await play(c.audio); cancelAnimationFrame(raf); setAt(0); };
  const inside = <><span><b><Quote>{c.text}</Quote></b><small>{t("you_on", { date: t.date(c.on, today) })}</small></span></>;
  if (!c.audio) return <div className="tape">{inside}</div>;
  return <button className="tape" aria-label={t("play_old")} onClick={e => { e.stopPropagation(); void start(); }}><span className="disk"><Icon n="play" size={26} /></span><span style={{ flex: 1 }}>{bars.length > 0 && <span className="bars">{bars.map((b, i) => <i key={i} className={i < at ? "on" : ""} style={{ height: `${Math.max(14, b * 100)}%` }} />)}</span>}{inside}</span></button>;
}
