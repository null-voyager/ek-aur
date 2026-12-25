"use client";
import { useEffect, useRef, useState } from "react";
import { MUSCLES } from "@/lib/moves";
import { freshness, type Log } from "@/lib/plan";
import { oldExcuses } from "@/lib/court";
import { pine, roundTree } from "@/lib/scene";
import { fresh, type Case } from "@/lib/state";
import type { Key } from "@/lib/i18n";
import { Tape } from "./Court";
import { newTrail } from "./App";
import { DayPicker, Icon, LangList, Sheet, TrackPicker, useApp } from "./ui";

const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

/** One tree for every workout. Pines from the gym, round trees from home, the newest one brightest. */
function Grove({ log }: { log: Log[] }) {
  const { t } = useApp(), el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = el.current!, c = cv.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, W = 1, H = 1; const t0 = performance.now();
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    const show = log.slice(-90), n = show.length, trees = show.map((l, i) => { const back = n > 1 ? 1 - i / (n - 1) : 0, row = Math.min(1, back * 0.86 + rnd(i) * 0.14); return { i, d: i === n - 1 ? 0 : row, x: i === n - 1 ? 0.5 : (0.5 + (i + 1) * 0.618) % 1, gym: l.place === "gym", h: 0.86 + 0.3 * rnd(i + 9) }; }).sort((a, b) => b.d - a.d);
    const draw = (now: number) => {
      const a = calm ? 9 : (now - t0) / 1000; c.clearRect(0, 0, W, H);
      const hill = (y: number, amp: number, ph: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 10) c.lineTo(x, y + Math.sin(x / 92 + ph) * amp); c.lineTo(W, H); const g = c.createLinearGradient(0, y - amp, 0, H); g.addColorStop(0, col); g.addColorStop(1, "rgba(45,53,59,0)"); c.fillStyle = g; c.fill(); };
      hill(H * 0.46, 7, 1, "#38464a"); hill(H * 0.66, 8, 3, "#3f4f4b");
      for (const { i, d, x, gym, h } of trees) { const near = 1 - d, up = Math.min(1, Math.max(0, a * 2.2 - (1 - d) * 1.1)), grow = 1 - Math.pow(1 - up, 3), y = H * (0.52 + 0.4 * near), size = (34 + 78 * near * near) * h * grow; if (size < 1) continue; c.fillStyle = c.strokeStyle = i === n - 1 ? "#a7c080" : mix([68, 86, 82], [124, 150, 106], near * 0.9); (gym ? pine : roundTree)(c, 14 + x * (W - 28), y, size, calm ? 0 : Math.sin(a * 0.7 + i) * 0.014); }
      if (!calm || a > 8) raf = requestAnimationFrame(draw);
    };
    fit(); addEventListener("resize", fit); raf = requestAnimationFrame(draw); return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); };
  }, [log]);
  return <canvas ref={el} className="grove" role="img" aria-label={t("trees", { n: log.length })} />;
}

/** Five leaves. Green ones have grown back. */
function Sprig({ full }: { full: number }) {
  const on = Math.round(full / 20), leaf = "M0 0C5-1.5 10-6.5 11-13C4-12.5-1-7.5 0 0Z";
  return <svg width="56" height="50" viewBox="0 0 56 50" aria-hidden="true"><path d="M28 48C27.4 38 28 28 28 15" stroke="#7d8c72" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    {[[28, 42, 1], [28, 36, -1], [28, 28, 1], [28, 23, -1], [28, 15, 0]].map(([x, y, side], i) => <path key={i} d={leaf} transform={`translate(${x} ${y}) ${side ? `scale(${side * 1.22} 1.22) rotate(14)` : "rotate(-40) scale(1.15)"}`} fill={i < on ? "#a7c080" : "#4b575a"} />)}</svg>;
}

export function Forest() {
  const { s, up, t, L, today, scene, fly, go } = useApp(), ready = freshness(s.log, today), [langs, setLangs] = useState(false), [sure, setSure] = useState(false), [play, setPlay] = useState<Case | null>(null);
  useEffect(() => { void scene.to({ zoom: 1, mid: 0, lift: 0.52, dim: 0.45, camp: 0, grow: 0 }, 1300); }, [scene]);
  const page = useRef<HTMLDivElement>(null);
  // Jugnu sits on the newest tree, and stays near the top while you read on.
  useEffect(() => fly.sit(() => { const g = page.current?.querySelector(".grove")?.getBoundingClientRect(); return g && g.top > -60 ? { x: g.left + g.width / 2 + 16, y: g.top + g.height * 0.4 } : { x: scene.cx + Math.min(200, scene.W / 2 - 44), y: 52 }; }), [fly, scene]);
  const cases = s.cases.slice().reverse().slice(0, 8), old = oldExcuses(s.cases), done = (c: Case) => t(c.result === "dismissed" ? "excused" : c.result === "lost" ? "lost" : c.days.includes(c.on) ? "paid_short" : "paid"), trees = (n: number) => (n === 1 ? t("tree_1") : t("trees", { n }));
  return <div className="col page" ref={page}>
    <div className="top" style={{ marginBottom: -30 }}><button className="bare" aria-label={t("back")} onClick={() => go("trail")}><Icon n="back" /></button></div>
    <section><h1>{s.log.length ? trees(s.log.length) : t("my_forest")}</h1><p className="sub" style={{ marginTop: -10 }}>{t(s.log.length ? "trees_sub" : "no_trees")}</p>{s.log.length > 0 && <div style={{ marginTop: 20 }}><Grove log={s.log} /></div>}</section>
    <section><div><h2>{t("leaves")}</h2><p className="sub">{t("leaves_sub")}</p></div><div className="sprigs">{MUSCLES.map(m => <div className="sprig" key={m}><Sprig full={ready[m]} />{t(`mu_${m}` as Key)}</div>)}</div></section>
    {cases.length > 0 && <section><h2>{t("cases")}</h2><div className="cases">{cases.map((c, i) => <div className="case" key={i}><span>{c.health ? t("private") : c.text ? `“${c.text}”` : t("private")}<small>{t.date(c.on)}. {done(c)}</small></span>{c.audio && old.includes(c) && <button className="round" style={{ width: 48, height: 48, minHeight: 0 }} aria-label={t("play_old")} onClick={() => setPlay(c)}><Icon n="play" /></button>}</div>)}</div></section>}
    <section><h2>{t("settings")}</h2>
      <div className="setting"><h3>{t("track")}</h3><TrackPicker value={s.place} onPick={place => up(o => ({ ...o, place, day: o.day && !o.day.stops.some(x => x.did.length) && !o.day.deal ? newTrail({ ...o, place }, today) : o.day }))} /></div>
      <div className="setting"><h3>{t("train_days")}</h3><DayPicker value={s.days} onChange={days => up(o => ({ ...o, days }))} /></div>
      <div className="setting"><h3>{t("language")}</h3><button className="langb" onClick={() => setLangs(true)}><b>{L.name}</b>{L.name !== L.en && <small>{L.en}</small>}</button>{!L.voice && <p className="sub">{t("screen_only")}</p>}</div>
      <button className="link" style={{ marginTop: 10 }} onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return; } up(() => ({ ...fresh(), lang: s.lang })); go("trail"); }}>{t(sure ? "erase_sure" : "erase")}</button>
    </section>
    {langs && <Sheet label={t("pick_language")} onClose={() => setLangs(false)}>{close => <><h2>{t("pick_language")}</h2><LangList value={L.code} onPick={lang => { up(o => ({ ...o, lang })); close(); }} /></>}</Sheet>}
    {play && <Sheet label={t("play_old")} onClose={() => setPlay(null)}><h2>{t.date(play.on)}</h2><Tape c={play} /></Sheet>}
  </div>;
}
