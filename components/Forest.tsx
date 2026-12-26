"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { getMove } from "@/lib/moves";
import type { Log } from "@/lib/plan";
import { Stroll, ringPath, ringsOf, setsText } from "@/lib/grove";
import { Icon, Sheet, useApp } from "./ui";

/** A slice of a tree: the rings of one workout, and gold for the "one more". */
export function Slice({ rings, size, className = "" }: { rings: boolean[]; size: number; className?: string }) {
  const n = rings.length, at = (i: number) => size * 0.42 * Math.pow((i + 1) / Math.max(3, n), 0.86), thick = Math.max(1.2, Math.min(3.4, (size * 0.17) / Math.max(4, n)));
  return <svg className={`slice ${className}`} width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden="true">
    <path d={ringPath(n - 1, size * 0.475)} fill="#46574a" />
    {rings.map((gold, i) => <path key={i} d={ringPath(i, at(i))} fill="none" stroke={gold ? "var(--moon)" : "var(--leaf)"} strokeWidth={gold ? thick * 1.35 : thick} opacity={gold ? 1 : 0.45 + (0.5 * (i + 1)) / n} />)}
  </svg>;
}
/** In the small picture every exercise is one ring, so you can still see them. */
const small = (l: Log) => l.stops.map(s => !!s.oneMore);

/** You turn round on the trail, and there they are: one tree for every workout, the newest one closest to you. */
export function Forest() {
  const { s, t, today, scene, fly, go, wide } = useApp(), n = s.log.length, [at, setAt] = useState(0), [open, setOpen] = useState<number | null>(null), [walked, setWalked] = useState(false);
  const walk = useMemo(() => new Stroll(Math.max(1, n), 1), [n]), raf = useRef(0), prev = useRef(0), way = useRef<HTMLDivElement>(null), touch = useRef<{ x: number; y: number; from: number; t: number; far: boolean } | null>(null), wheel = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { scene.turn(); void scene.to({ ...scene.facing(walk.at), wood: 1, zoom: 1, mid: 0, dim: 0, flood: 0, planks: 0, camp: 0, grow: 1 }, 1300); }, [scene, walk, wide]);
  useEffect(() => { const far = open === null; void scene.to(scene.low ? { lift: 0, sky: 0.1 } : { lift: far ? 0.035 : -0.19, sky: far ? 0.158 : -0.15 }, far ? 900 : 600); }, [scene, open, wide]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(wheel.current); }, []);

  const step = (now: number) => {
    const on = walk.step(Math.min(50, now - prev.current)); prev.current = now; scene.set(scene.facing(Math.max(0, walk.at))); setAt(Math.max(0, Math.min(n - 1, Math.round(walk.at)))); raf.current = on ? requestAnimationFrame(step) : 0;
  };
  const move = () => { if (!walked) setWalked(true); if (!raf.current) { prev.current = performance.now(); raf.current = requestAnimationFrame(step); } };
  const pull = (dy: number, ms: number) => { walk.per = scene.stride; walk.pull(dy, ms); move(); };
  // The wheel needs a listener that may stop the page from scrolling, and React's own can't.
  const roll = useRef(pull); useEffect(() => { roll.current = pull; });
  useEffect(() => {
    const el = way.current; if (!el || n < 2) return;
    const on = (e: WheelEvent) => { e.preventDefault(); const px = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1); roll.current(-Math.max(-160, Math.min(160, px)) * 0.8, 16); clearTimeout(wheel.current); wheel.current = setTimeout(() => walk.to(walk.at), 130); };
    el.addEventListener("wheel", on, { passive: false }); return () => el.removeEventListener("wheel", on);
  }, [n, walk]);
  const key = (e: React.KeyboardEvent) => {
    const fwd = document.dir === "rtl" ? -1 : 1, by = ({ ArrowUp: 1, ArrowDown: -1, ArrowRight: fwd, ArrowLeft: -fwd, PageUp: 5, PageDown: -5, Home: -1e6, End: 1e6 } as Record<string, number>)[e.key];
    if (by) { e.preventDefault(); walk.by(by); move(); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(at); }
  };
  const tap = (x: number, y: number) => { const j = scene.treeAt(x, y); if (j === null) return; if (j === at && !raf.current) setOpen(j); else { walk.to(j, 220); move(); } };

  // Jugnu waits beside the tree you look at, on the side of the trail.
  useEffect(() => fly.sit(() => { const q = scene.tree(Math.max(0, Math.min(n - 1, Math.round(walk.at)))); return q ? { x: q.x - q.side * q.h * (q.half + 0.05), y: q.y - q.h * 0.5 } : { x: scene.cx + scene.U * 0.1, y: scene.H * 0.56 }; }), [fly, scene, walk, n]);

  const l = s.log[n - 1 - at], when = (l: Log) => t.list(t.day(l.day), t.date(l.day, today)), where = (l: Log) => t.list(t(l.place), t("minutes", { n: l.minutes }));
  return <>
    {n > 0 && <div ref={way} className="ways" role="slider" tabIndex={0} aria-orientation="vertical" aria-label={t("forest")} aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1} aria-valuetext={l ? `${when(l)}. ${where(l)}` : ""} onKeyDown={key}
      onPointerDown={e => { if (e.button > 0 || touch.current) return; e.currentTarget.setPointerCapture(e.pointerId); touch.current = { x: e.clientX, y: e.clientY, from: e.clientY, t: e.timeStamp, far: false }; }}
      onPointerMove={e => { const q = touch.current; if (!q || n < 2) return; if (!q.far && Math.abs(e.clientY - q.from) < 7) return; if (!q.far) { q.far = true; q.y = e.clientY; q.t = e.timeStamp; return; } pull(e.clientY - q.y, e.timeStamp - q.t); q.y = e.clientY; q.t = e.timeStamp; }}
      onPointerUp={e => { const q = touch.current; touch.current = null; if (!q) return; if (q.far) { if (e.timeStamp - q.t > 80) walk.to(walk.at); else walk.letGo(); move(); } else tap(e.clientX, e.clientY); }}
      onPointerCancel={() => { if (touch.current?.far) { walk.to(walk.at); move(); } touch.current = null; }} />}
    <div className="col over">
      <div className="top"><button className="bare" aria-label={t("back")} onClick={() => go("trail")}><Icon n="back" /></button></div>
      <div className="tell"><h1>{!n ? t("forest") : n === 1 ? t("tree_1") : t("trees", { n })}</h1><p className="sub">{t(n ? "trees_sub" : "no_trees")}</p></div>
      <div className="gap" />
      {l ? <button className="card" onClick={() => setOpen(at)}><Slice rings={small(l)} size={52} /><span><b>{when(l)}</b><small>{where(l)}</small></span><Icon n="next" /></button>
        : <div className="row"><button className="btn" onClick={() => go("trail")}>{t("to_trail")}</button></div>}
      <p className={`link hint ${n > 1 && !walked ? "" : "gone"}`}>{t("walk_back")}</p>
    </div>
    {open !== null && s.log[n - 1 - open] && <Workout l={s.log[n - 1 - open]} title={when(s.log[n - 1 - open])} sub={where(s.log[n - 1 - open])} onClose={() => setOpen(null)} />}
  </>;
}

/** One workout, seen from the inside. */
function Workout({ l, title, sub, onClose }: { l: Log; title: string; sub: string; onClose: () => void }) {
  const { t } = useApp();
  return <Sheet label={title} onClose={onClose}>
    <div className="inside"><Slice rings={ringsOf(l)} size={118} className="big-slice" /><div><h2>{title}</h2><p className="sub">{sub}</p></div></div>
    <ul className="rows">{l.stops.map((x, i) => <li className="item" key={i}>
      <span><b>{t.move(x.move)}</b>{x.oneMore && <small className="goldw">{t("one_more")}</small>}</span>
      <span className="nums"><b dir="ltr">{setsText(x.did)}{getMove(x.move)?.unit === "secs" ? " s" : ""}</b>{x.kg !== undefined && <small>{t("kg", { n: x.kg })}</small>}</span></li>)}</ul>
  </Sheet>;
}
