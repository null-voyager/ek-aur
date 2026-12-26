"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { webCode } from "@/lib/i18n";
import { getMove } from "@/lib/moves";
import { currentStop, moveOn, swapStop } from "@/lib/plan";
import { Rings } from "@/lib/rings";
import { line, buzz, hush, knock, wake, warm } from "@/lib/voice";
import { Stops, Weight, reshape } from "./Trail";
import { Icon, Stepper, Twice, useApp, useAwake } from "./ui";

type Phase = "ready" | "count" | "rest" | "walk";
export const BEAT = 2600;               // one rep, in milliseconds
export const LEAD = 5000;               // time to get into position. A tap starts at once
const HOLD = 1100;                      // the breath before the "one more"
const REST = { gym: 75, home: 30 };     // seconds

/** One stop after another: get ready, count, rest, walk on. */
export function Walk() {
  const { s, up, t, L, today, scene, fly, go, say, talk, talking, wide } = useApp(), day = s.day;
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLButtonElement>(null), title = useRef<HTMLDivElement>(null), rings = useRef<Rings | null>(null), alive = useRef(true), held = useRef(false), early = useRef(false), silent = useRef(talking);
  const [i, setI] = useState(() => (day ? Math.min(currentStop(day), day.stops.length - 1) : 0)), [phase, setPhase] = useState<Phase>("ready");
  const [n, setN] = useState(0), [left, setLeft] = useState(0), [paused, setPaused] = useState(false), [gold, setGold] = useState(false);
  const stop = day?.stops[i], m = stop && getMove(stop.move), secs = m?.unit === "secs", target = stop?.target ?? 1, more = !!stop?.oneMore;
  const last = !!day && i >= day.stops.length - 1, setsLeft = stop ? stop.sets - stop.did.length : 0, nextStop = day?.stops[i + 1];
  /** The coach. It keeps quiet while Jugnu is talking with you. */
  const coach = useCallback((key: string, rate?: number) => { if (!silent.current) void say(key, rate); }, [say]);
  useEffect(() => { silent.current = talking; }, [talking]);
  useAwake();

  useEffect(() => { if (!day || !stop) go("trail"); }, [day, stop, go]);
  useEffect(() => {
    alive.current = true; const r = new Rings(canvas.current!); rings.current = r; const b = box.current!; let was = { y: 0, d: 0, win: "" };
    // When the words below need more or less room, the ring moves and grows there smoothly.
    const o = new ResizeObserver(() => { const now = { y: b.offsetTop + b.offsetHeight / 2, d: b.offsetHeight, win: `${innerWidth} ${innerHeight}` }; r.fit(); if (!scene.calm && now.d && was.win === now.win && Math.abs(was.y - now.y) + Math.abs(was.d - now.d) > 1) b.animate([{ transform: `translateY(${was.y - now.y}px) scale(${was.d / now.d})` }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.16, 1, .3, 1)" }); was = now; });
    o.observe(b.parentElement!); o.observe(b);
    return () => { alive.current = false; r.end(); o.disconnect(); hush(); };
  }, [scene]);
  useEffect(() => { warm([...Array.from({ length: 12 }, (_, k) => `n${k + 1}`), "n20", "n30", "v_go", "v_one_more", "v_rest"].map(k => line(L, k)).filter(x => x !== undefined)); }, [L]); // so no number comes late

  // Move close to the stop, until its rings fill a calm clearing.
  useEffect(() => { if (phase === "walk") return; const b = box.current!; void scene.to({ p: scene.start + i, zoom: 3.1, mid: 1, pan: 0, wood: 0, lift: (b.offsetTop + b.offsetHeight / 2) / scene.H - scene.front, dim: 1, camp: 0, grow: 1 }, 1100); }, [scene, i, phase, wide]);
  useEffect(() => { const r = rings.current; if (!r) return; r.total = secs ? Math.max(1, Math.round(target / 5)) : target; r.gold = more; if (phase === "ready" || phase === "walk") { r.done = 0; r.rest = 0; } }, [phase, secs, target, more]);

  const endSet = (did: number) => { setGold(false); setPaused(false); held.current = false; if (did < 1) return setPhase("ready"); up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, did: [...x.did, did] } : x)) }))); setLeft(REST[day?.place ?? "gym"]); setPhase("rest"); };
  const walkOn = async () => {
    setPhase("walk"); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); const words = title.current, foot = words ? words.offsetTop + words.offsetHeight : 0, sky = words ? scene.moonUnder(foot) : 0.2; // the new title is there now, and the moon stays under it
    if (sky < 0 || scene.v.sky < 0) scene.set({ sky: sky < 0 ? sky : 0.42 }); // nobody sees it in the clearing. From behind the hills it rises, and never crosses the words
    await scene.to({ zoom: scene.clear(foot, (day?.stops.length ?? 1) - 1 - i), mid: 0, lift: 0, sky, dim: 0 }, 850); if (!alive.current) return;
    await scene.to({ p: scene.start + i + 1 }, 1700); if (scene.calm) await new Promise(r => setTimeout(r, 1400)); if (!alive.current) return; setI(i + 1); setPhase("ready");
  };
  const leave = () => { if (last) go("finish"); else void walkOn(); };
  const onward = () => { if (setsLeft > 0) { setPhase("ready"); coach(setsLeft === 1 ? "v_last" : "v_set"); } else leave(); };
  const act = useRef({ endSet, onward, leave }); useEffect(() => { act.current = { endSet, onward, leave }; });
  // Jugnu may have ended this exercise, because it hurts or the machine isn't there. Then the trail goes on.
  const finished = phase === "ready" && !!stop && setsLeft <= 0 && !talking;
  useEffect(() => { if (finished) act.current.leave(); }, [finished]);

  // The coach counts at a steady pace, and Jugnu draws one ring for every rep.
  useEffect(() => {
    if (phase !== "count") return; const r = rings.current!, beat = secs ? 1000 : BEAT, per = secs ? 5 : 1; let raf = 0, over: ReturnType<typeof setTimeout> | undefined, prev = performance.now(), run = -LEAD, said = 0, shown = -Math.ceil(LEAD / 1000), asked = false, begun = false; early.current = false; setN(shown);
    const off = fly.sit(() => r.tip(), { hard: true, size: 0.85 }), wait = more && !secs && target > 1 ? HOLD : 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick); const dt = Math.min(100, now - prev); prev = now; if (held.current) return; if (early.current && run < -900) run = -900; run += dt;
      if (!begun && run > -1000) { begun = true; coach("v_go"); }
      if (run < 0) { const k = -Math.ceil(-run / 1000); if (k !== shown) { shown = k; setN(k); if (k > -4 && k < -1) knock(); } return; }
      if (shown) { shown = 0; setN(0); }
      const turn = beat * (target - 1), at = Math.max(0, wait && run > turn ? Math.max(turn, run - wait) : run); r.done = Math.min(target / per, at / beat / per);
      if (wait && !asked && run > turn + 250) { asked = true; setGold(true); coach("v_one_more"); fly.sparkle(10); buzz(60); }
      const whole = Math.min(target, Math.floor(at / beat)); if (whole <= said) return; said = whole; setN(whole);
      if (!secs || whole % 5 === 0) { r.beat(); knock(false, more && whole === target); } if (!secs || whole % 10 === 0) coach(`n${whole}`, 1.05);
      if (whole === target) { cancelAnimationFrame(raf); fly.sparkle(more ? 30 : 12); over = setTimeout(() => act.current.endSet(target), 950); }
    };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearTimeout(over); off(); }; // "Done" in the last second must not write the set twice
  }, [phase, target, secs, more, fly, coach]);

  // Rest: the rings turn into still water, and the circle around them runs out.
  const place = day?.place ?? "gym", through = !!stop?.warm && !last, restless = !!stop?.warm || (last && setsLeft <= 0), total = REST[place];
  useEffect(() => {
    if (phase !== "rest") return; if (restless) { if (!through) return; const id = setTimeout(() => act.current.onward(), 500); return () => clearTimeout(id); }
    const end = performance.now() + total * 1000, id = setInterval(tick, 100); setLeft(total); coach("v_rest");
    function tick() { const ms = Math.max(0, end - performance.now()); if (rings.current) rings.current.rest = Math.max(0.001, ms / total / 1000); setLeft(Math.ceil(ms / 1000)); if (!ms) { clearInterval(id); buzz([90, 70, 90]); act.current.onward(); } }
    return () => { clearInterval(id); if (rings.current) rings.current.rest = 0; };
  }, [phase, restless, through, total, coach]);
  useEffect(() => { if (phase === "count" || phase === "walk") return; return fly.sit(() => { const b = canvas.current?.getBoundingClientRect(); return b ? { x: b.left + b.width * 0.5 + b.width * 0.36, y: b.top + b.height * 0.1 } : null; }); }, [phase, fly]);
  useEffect(() => { if (phase !== "walk") return; return fly.sit(() => { const p = scene.place(Math.min(scene.start + i + 1, scene.v.p + 0.55)); return { x: p.x, y: p.y - 58 * p.s }; }); }, [phase, fly, scene, i]);

  if (!day || !stop || !m) return null;
  const skip = () => { up(o => reshape(o, d => moveOn(d, i))); leave(); };
  const tapRings = () => { if (phase !== "count") return; if (n < 0) { early.current = true; return; } held.current = !held.current; setPaused(held.current); if (held.current) hush(); };
  const resting = phase === "rest" && !restless, number = phase === "count" ? Math.abs(n) : resting ? left : phase === "rest" ? stop.did.at(-1) ?? 0 : target;
  const info = t.list(stop.sets > 1 && t("set_of", { a: Math.min(stop.sets, stop.did.length + (phase === "rest" ? 0 : 1)), b: stop.sets }), stop.kg !== undefined && phase !== "ready" && t("kg", { n: stop.kg })), nextName = t("walking", { move: nextStop ? t.move(nextStop.move) : "" });
  return <>
    <Stops day={day} at={i} />
    <div className={`col set on-${phase}`} inert={talking}>
      <div className="top"><button className="bare" aria-label={t("close")} onClick={() => go("trail")}><Icon n="close" /></button><button className="bare" aria-label={t(s.quiet ? "sound_on" : "sound_off")} onClick={() => { wake(); up(o => ({ ...o, quiet: !o.quiet })); }}><Icon n={s.quiet ? "quiet" : "sound"} /></button></div>
      <div className="name" ref={title}>{phase === "walk" ? <h1 key="next">{nextName}</h1> : <><h1>{t.move(stop.move)}</h1><p className="sub">{resting ? t("rest") : info || "\u00a0"}</p></>}</div>
      <div className="clearing"><button className="ringbox" ref={box} onClick={tapRings} disabled={phase !== "count"} aria-label={n < 0 ? t("go") : paused ? t("keep_going") : t("tap_pause")}>
        <canvas ref={canvas} aria-hidden="true" /><span key={phase === "count" ? n : phase} className={`big ${phase === "count" && n ? "tick" : ""} ${phase === "count" && n < 0 ? "soon" : ""}`} role="timer">{number}{(secs && phase !== "rest" && !(phase === "count" && n < 0)) || resting ? <i>s</i> : null}</span>
      </button></div>
      <div className="under">
        {phase === "ready" && <>{stop.kg !== undefined && <Weight i={i} />}<p className="cue">{t.cue(stop.move)}</p></>}
        {phase === "count" && (gold ? <p className="onemore" lang={webCode(L.code)}>{L.more}</p> : <p className="sub">{paused ? t("paused") : n < 0 ? t(!i && !stop.did.length && L.voice && !s.quiet ? "hands_free" : "get_set") : n < 4 ? t("tap_pause") : ""}</p>)}
        {phase === "rest" && !through && <><p className="sub">{t("you_did")}</p><Stepper label={t("you_did")} value={stop.did.at(-1) ?? 0} step={secs ? 5 : 1} min={1} onChange={v => up(o => reshape(o, d => ({ ...d, stops: d.stops.map((x, k) => (k === i ? { ...x, did: [...x.did.slice(0, -1), v] } : x)) })))} /></>}
      </div>
      <div className="row">
        {phase === "ready" && <button className="btn" onClick={() => { wake(); setPhase("count"); }}>{t("go")}</button>}
        {phase === "count" && <button className="btn quiet" onClick={() => endSet(Math.max(0, n))}>{t(n < 1 ? "back" : "done")}</button>}
        {phase === "rest" && !through && <button className={`btn ${last && setsLeft <= 0 ? "" : "quiet"}`} onClick={onward}>{setsLeft > 0 ? t("skip_rest") : last ? t("finish") : nextName}</button>}
        {(phase === "ready" || (phase === "rest" && !through)) && <button className="round" aria-label={t("talk")} onClick={talk}><Icon n="mic" size={26} /></button>}
      </div>
      {phase === "ready" ? (stop.did.length ? (last ? <Twice label={t("finish")} sure={t("enough_sure")} onDo={skip} /> : <button className="link" onClick={skip}>{t("next_stop")}</button>) : <button className="link" onClick={() => up(o => reshape(o, d => swapStop(d, i, o.log, today)))}>{t("swap")}</button>) : <div className="link" />}
    </div>
  </>;
}
