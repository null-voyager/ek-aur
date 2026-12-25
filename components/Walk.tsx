"use client";
import { useEffect, useRef, useState } from "react";
import { getMove } from "@/lib/moves";
import { currentStop, moveOn, swapStop } from "@/lib/plan";
import { Rings } from "@/lib/rings";
import { hush, knock, quiet, setQuiet, wake } from "@/lib/voice";
import { Stops, Weight, reshape } from "./Trail";
import { Icon, Stepper, useApp } from "./ui";

type Phase = "ready" | "count" | "rest" | "walk";
export const BEAT = 2600;               // one rep, in milliseconds
const LEAD = 1700, HOLD = 1100;         // before the first rep, and before the "one more"
const REST = { gym: 75, home: 30 };     // seconds

/** One stop after another: get ready, count, rest, walk on. */
export function Walk() {
  const { s, up, t, L, today, scene, fly, go, say, talk } = useApp(), day = s.day;
  const canvas = useRef<HTMLCanvasElement>(null), rings = useRef<Rings | null>(null), alive = useRef(true), held = useRef(false);
  const [i, setI] = useState(() => (day ? Math.min(currentStop(day), day.stops.length - 1) : 0)), [phase, setPhase] = useState<Phase>("ready");
  const [n, setN] = useState(-1), [left, setLeft] = useState(0), [paused, setPaused] = useState(false), [gold, setGold] = useState(false), [mute, setMute] = useState(quiet);
  const stop = day?.stops[i], m = stop && getMove(stop.move), secs = m?.unit === "secs", target = stop?.target ?? 1, more = !!stop?.oneMore;
  const last = !!day && i >= day.stops.length - 1, setsLeft = stop ? stop.sets - stop.did.length : 0, nextStop = day?.stops[i + 1];

  useEffect(() => { if (!day || !stop) go("trail"); }, [day, stop, go]);
  useEffect(() => {
    alive.current = true; const r = new Rings(canvas.current!); rings.current = r; addEventListener("resize", r.fit);
    let lock: { release: () => Promise<void> } | null = null; // keep the phone awake during a workout
    void (navigator as { wakeLock?: { request: (k: "screen") => Promise<typeof lock> } }).wakeLock?.request("screen").then(l => { if (alive.current) lock = l; else void l?.release(); }).catch(() => {});
    return () => { alive.current = false; r.end(); removeEventListener("resize", r.fit); void lock?.release(); hush(); };
  }, []);

  // Move close to the stop, so its rings fill the screen.
  useEffect(() => { if (phase === "walk") return; const b = canvas.current!.getBoundingClientRect(); void scene.to({ p: scene.start + i, zoom: 3.1, mid: 1, lift: (b.top + b.height / 2) / scene.H - 0.742, dim: 0.93, camp: 0, grow: 0 }, 1100); }, [scene, i, phase]);
  useEffect(() => { const r = rings.current; if (!r) return; r.total = secs ? Math.max(1, Math.round(target / 5)) : target; r.gold = more; if (phase === "ready" || phase === "walk") { r.done = 0; r.rest = 0; } }, [phase, secs, target, more]);

  const endSet = (did: number) => { setGold(false); setPaused(false); held.current = false; if (did < 1) return setPhase("ready"); up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, did: [...x.did, did] } : x)) }))); setLeft(REST[day?.place ?? "gym"]); setPhase("rest"); };
  const walkOn = async () => {
    setPhase("walk"); await scene.to({ zoom: 1, mid: 0, lift: 0, dim: 0 }, 850); if (!alive.current) return;
    await scene.to({ p: scene.start + i + 1 }, 1700); if (!alive.current) return; setI(i + 1); setPhase("ready");
  };
  const onward = () => { if (setsLeft > 0) { setPhase("ready"); void say(setsLeft === 1 ? "v_last" : "v_set"); } else if (last) go("finish"); else void walkOn(); };
  const act = useRef({ endSet, onward }); useEffect(() => { act.current = { endSet, onward }; });

  // The coach counts at a steady pace, and Jugnu draws one ring for every rep.
  useEffect(() => {
    if (phase !== "count") return; const r = rings.current!, beat = secs ? 1000 : BEAT, per = secs ? 5 : 1; let raf = 0, prev = performance.now(), run = -LEAD, said = 0, asked = false; setN(0);
    const off = fly.sit(() => r.tip(), { hard: true, size: 0.85 }), wait = more && !secs && target > 1 ? HOLD : 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(100, now - prev); prev = now; if (held.current) return; run += dt;
      const turn = beat * (target - 1), at = Math.max(0, wait && run > turn ? Math.max(turn, run - wait) : run); r.done = Math.min(target / per, at / beat / per);
      if (wait && !asked && run > turn + 250) { asked = true; setGold(true); void say("v_one_more"); fly.sparkle(10); }
      const whole = Math.min(target, Math.floor(at / beat)); if (whole <= said) return; said = whole; setN(whole);
      if (!secs || whole % 5 === 0) { r.beat(); knock(false, more && whole === target); } if (!secs || whole % 10 === 0) void say(`n${whole}`, 1.05);
      if (whole === target) { cancelAnimationFrame(raf); fly.sparkle(more ? 30 : 12); setTimeout(() => { if (alive.current) act.current.endSet(target); }, 950); }
    };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); off(); };
  }, [phase, target, secs, more, fly, say]);

  // Rest: the rings turn into still water, and the circle around them runs out.
  const place = day?.place ?? "gym", restless = !!stop?.warm || (last && setsLeft <= 0), total = REST[place];
  useEffect(() => {
    if (phase !== "rest") return; if (restless) { if (last) return; const id = setTimeout(() => act.current.onward(), 500); return () => clearTimeout(id); }
    const end = performance.now() + total * 1000; setLeft(total); void say("v_rest");
    const id = setInterval(() => { const ms = Math.max(0, end - performance.now()); if (rings.current) rings.current.rest = Math.max(0.001, ms / total / 1000); setLeft(Math.ceil(ms / 1000)); if (!ms) { clearInterval(id); act.current.onward(); } }, 100);
    return () => { clearInterval(id); if (rings.current) rings.current.rest = 0; };
  }, [phase, restless, total, last, say]);
  useEffect(() => { if (phase === "count" || phase === "walk") return; return fly.sit(() => { const b = canvas.current?.getBoundingClientRect(); return b ? { x: b.left + b.width * 0.5 + b.width * 0.36, y: b.top + b.height * 0.1 } : null; }); }, [phase, fly]);
  useEffect(() => { if (phase !== "walk") return; return fly.sit(() => { const p = scene.place(Math.min(scene.start + i + 1, scene.v.p + 0.55)); return { x: p.x, y: p.y - 58 * p.s }; }); }, [phase, fly, scene, i]);

  if (!day || !stop || !m) return null;
  const pause = () => { if (phase !== "count") return; held.current = !held.current; setPaused(held.current); if (held.current) hush(); };
  const number = phase === "count" ? Math.max(0, n) : phase === "rest" && !restless ? left : phase === "rest" ? stop.did.at(-1) ?? 0 : target, info = [stop.sets > 1 && t("set_of", { a: Math.min(stop.sets, stop.did.length + (phase === "rest" ? 0 : 1)), b: stop.sets }), stop.kg !== undefined && phase !== "ready" && t("kg", { n: stop.kg })].filter(Boolean).join(", ");
  return <>
    <Stops day={day} at={i} />
    <div className={`col set on-${phase}`}>
      <div className="top"><button className="bare" aria-label={t("close")} onClick={() => go("trail")}><Icon n="close" /></button><button className="bare" aria-label={t(mute ? "sound_on" : "sound_off")} onClick={() => { wake(); setQuiet(!mute); setMute(!mute); }}><Icon n={mute ? "quiet" : "sound"} /></button></div>
      <div className="name">{phase === "walk" ? <h1 key="next">{t("walking", { move: nextStop ? t.move(nextStop.move) : "" })}</h1> : <><h1>{t.move(stop.move)}</h1><p className="sub">{phase === "rest" && !restless ? t("rest") : info || " "}</p></>}</div>
      <button className="ringbox" onClick={pause} tabIndex={phase === "count" ? 0 : -1} aria-label={paused ? t("keep_going") : t("tap_pause")}>
        <canvas ref={canvas} aria-hidden="true" /><span key={phase === "count" ? n : phase} className={`big ${phase === "count" && n > 0 ? "tick" : ""}`} role="timer">{number}{(secs && phase !== "rest") || (phase === "rest" && !restless) ? <i>s</i> : null}</span>
      </button>
      <div className="under">
        {phase === "ready" && <>{stop.kg !== undefined && <Weight i={i} />}<p className="cue">{t.cue(stop.move)}</p></>}
        {phase === "count" && (gold ? <p className="onemore">{L.more}</p> : <p className="sub">{paused ? t("paused") : n < 1 ? t("get_set") : n < 4 ? t("tap_pause") : ""}</p>)}
        {phase === "rest" && !stop.warm && <><p className="sub">{t("you_did")}</p><Stepper label={t("you_did")} value={stop.did.at(-1) ?? 0} step={secs ? 5 : 1} min={1} onChange={v => up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, did: [...x.did.slice(0, -1), v] } : x)) })))} /></>}
      </div>
      <div className="row">
        {phase === "ready" && <button className="btn" onClick={() => { wake(); void say("v_go"); setPhase("count"); }}>{t("go")}</button>}
        {phase === "count" && <button className="btn quiet" onClick={() => endSet(Math.max(0, n))}>{t("done")}</button>}
        {phase === "rest" && !stop.warm && <button className={`btn ${last && setsLeft <= 0 ? "" : "quiet"}`} onClick={onward}>{setsLeft > 0 ? t("skip_rest") : last ? t("finish") : t("walking", { move: nextStop ? t.move(nextStop.move) : "" })}</button>}
        {(phase === "ready" || (phase === "rest" && !stop.warm)) && <button className="round" aria-label={t("talk")} onClick={talk}><Icon n="mic" size={26} /></button>}
      </div>
      {phase === "ready" ? (stop.did.length ? <button className="link" onClick={() => { up(o => reshape(o, d => moveOn(d, i))); if (last) go("finish"); else void walkOn(); }}>{t(last ? "finish" : "next_stop")}</button> : <button className="link" onClick={() => up(o => reshape(o, d => swapStop(d, i, o.log, today)))}>{t("swap")}</button>) : <div className="link" />}
    </div>
  </>;
}
