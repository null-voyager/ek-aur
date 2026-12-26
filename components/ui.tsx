"use client";
import { Fragment, createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { State } from "@/lib/state";
import type { Fact } from "@/lib/talk";
import type { Place } from "@/lib/moves";
import { webCode, type Key, type T } from "@/lib/i18n";
import { onBack } from "@/lib/back";
import { LANGS, type Language } from "@/lib/langs";
import { curl, dayLetters, pieces } from "@/lib/scripts";
import type { Scene } from "@/lib/scene";
import type { Firefly } from "@/lib/firefly";

export type Screen = "trail" | "walk" | "finish" | "court" | "forest" | "settings" | "cases";
export type App = {
  s: State; up: (f: (s: State) => State) => void; today: string;
  t: T; L: Language; scene: Scene; fly: Firefly; wide: number; // changes when the phone is turned, so the picture can find its new place
  go: (to: Screen) => void; talk: () => void;
  /** True while Jugnu is open. The coach keeps quiet then. */
  talking: boolean;
  /** Says one of our own lines in the person's language. Quietly does nothing where there is no voice. */
  say: (key: string, rate?: number) => Promise<boolean>;
  sample?: { miss?: () => void; leave?: () => void; show?: () => void };
};
export const AppContext = createContext<App | null>(null);
export const useApp = () => useContext(AppContext)!;

const SHAPES = {
  mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor" stroke="none" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  check: <path d="M5 12.8l4.4 4.4L19 7.4" strokeWidth="3" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M6 12h12M12 6v12" />,
  swap: <path d="M7 4L3.5 7.5 7 11M4 7.5h13M17 13l3.5 3.5L17 20M20 16.5H7" />,
  undo: <path d="M8 4.5L3.8 8.7 8 13M4.3 8.7H14a5.6 5.6 0 0 1 0 11.2h-3.5" />,
  tree: <path d="M12 2.8l4.4 6.1h-2.1l3.9 5.6h-2.3l3 4.3H5.1l3-4.3H5.8l3.9-5.6H7.6zM12 18.8v2.7" fill="currentColor" strokeWidth="1.4" />,
  tune: <><path d="M4 7.5h7M18 7.5h2M4 16.5h2M13 16.5h7" /><circle cx="14.5" cy="7.5" r="2.6" /><circle cx="9.5" cy="16.5" r="2.6" /></>,
  play: <path d="M8.5 5.8v12.4l9.8-6.2z" fill="currentColor" />,
  pause: <path d="M9 6.5v11M15 6.5v11" strokeWidth="3.4" />,
  send: <path d="M12 19V5.5M6 11l6-6 6 6" />,
  type: <><rect x="2.8" y="6" width="18.4" height="12" rx="3" /><path d="M7 10.2h.01M10.4 10.2h.01M13.7 10.2h.01M17 10.2h.01M8.5 14h7" /></>,
  sound: <><path d="M4 9.7v4.6h3.4l4.6 4V5.7l-4.6 4z" fill="currentColor" /><path d="M15.6 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.7 7.7 0 0 1 0 10.8" /></>,
  quiet: <><path d="M4 9.7v4.6h3.4l4.6 4V5.7l-4.6 4z" fill="currentColor" /><path d="M16 9.8l4.6 4.6M20.6 9.8L16 14.4" /></>,
  back: <path d="M14.5 5L8 12l6.5 7" className="flip" />,
  down: <path d="M6 9.5l6 6 6-6" />,
  next: <path d="M9.5 5l6.5 7-6.5 7" className="flip" />,
  gym: <path d="M7 7.5v9M3.8 10v4M17 7.5v9M20.2 10v4M7 12h10" strokeWidth="2.4" />,
  home: <path d="M4 11.6L12 5l8 6.6M6.5 10v9h11v-9" />,
};
export type IconName = keyof typeof SHAPES;
export const Icon = ({ n, size = 24 }: { n: IconName; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SHAPES[n]}</svg>;

/** A place for Jugnu to sit while this is on screen. */
export function Seat({ size = 1, className = "" }: { size?: number; className?: string }) {
  const { fly } = useApp(), el = useRef<HTMLSpanElement>(null);
  useEffect(() => fly.sit(() => { const r = el.current?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, { size, top: true }), [fly, size]);
  return <span ref={el} className={`seat ${className}`} aria-hidden="true" />;
}

/** Keeps the screen on, also after you've been in another app for a moment. */
export function useAwake(on = true) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return; let lock: WakeLockSentinel | null = null, live = true; const release = (l: WakeLockSentinel | null) => void l?.release().catch(() => {});
    const ask = () => { if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then(l => { if (live) lock = l; else release(l); }).catch(() => {}); };
    ask(); document.addEventListener("visibilitychange", ask); return () => { live = false; document.removeEventListener("visibilitychange", ask); release(lock); };
  }, [on]);
}
/** A small link for things you can't take back: it asks for a second tap. */
export function Twice({ label, sure, onDo }: { label: string; sure: string; onDo: () => void }) {
  const [asked, setAsked] = useState(false); useEffect(() => { if (!asked) return; const id = setTimeout(() => setAsked(false), 5000); return () => clearTimeout(id); }, [asked]);
  return <button className={`link ${asked ? "sure" : ""}`} onClick={() => { if (!asked) return setAsked(true); setAsked(false); onDo(); }}><span aria-live="polite">{asked ? sure : label}</span></button>;
}
/** One tap is one tap. A quick second one doesn't press the button that has just appeared under your finger. And when the button you pressed is gone, the focus moves to the page, not to nowhere. */
export function useOneTap(page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let last = -1e4, x = 0, y = 0, pressed: Element | null = null, there = new Set<Element>();
    const tap = (e: MouseEvent) => {
      const b = (e.target as Element).closest("button"), gap = performance.now() - last; if (!e.detail || b?.closest(".stepper")) return after(b); // from the keyboard, or plus and minus, where every tap counts
      // another button that was there all along is always meant, however quickly you tap it
      const again = b && Math.hypot(e.clientX - x, e.clientY - y) < 40 && (b === pressed ? gap < 400 : gap < 700 && !there.has(b));
      last = performance.now(); x = e.clientX; y = e.clientY; if (again) { e.preventDefault(); e.stopPropagation(); return; }
      pressed = b; there = new Set(((e.target as Element).closest(".veil") ?? document).querySelectorAll("button")); after(b); // under an open sheet nothing counts as being there
    };
    const after = (b: Element | null) => { if (b) setTimeout(() => { if (!b.isConnected && document.activeElement === document.body) (document.querySelector<HTMLElement>("[role=dialog]") ?? page.current)?.focus({ preventScroll: true }); }, 100); };
    addEventListener("click", tap, true); return () => removeEventListener("click", tap, true);
  }, [page]);
}
/** The phone's back button and Escape do this while the component is on screen. */
export function useBack(back: () => void, on = true) { const now = useRef(back); useEffect(() => { now.current = back; }); useEffect(() => (on ? onBack(() => now.current()) : undefined), [on]); }

const CAN = 'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]';
/** A sheet that grows from the ground. The back button, Escape, the cross and a tap outside all close it. */
export function Sheet({ label, onClose, children, className = "" }: { label: string; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode); className?: string }) {
  const { t } = useApp(), box = useRef<HTMLElement>(null), [out, setOut] = useState(false), end = useRef(onClose), over = useRef(false);
  useEffect(() => { end.current = onClose; });
  const close = () => { if (over.current) return; over.current = true; setOut(true); setTimeout(() => end.current(), 240); };
  useBack(close);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = box.current!;
    // the keyboard stays inside: after the last button comes the first one again
    const key = (e: KeyboardEvent) => { if (e.key !== "Tab") return; const all = [...el.querySelectorAll<HTMLElement>(CAN)], here = document.activeElement, i = all.indexOf(here as HTMLElement); if (!all.length || (i > 0 && i < all.length - 1)) return; if (i < 0 || (e.shiftKey ? i === 0 : i === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } };
    el.focus({ preventScroll: true }); addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); before?.focus?.({ preventScroll: true }); };
  }, []);
  // it lies over the whole app, so it stays put when the page under it scrolls
  return createPortal(<div className={`veil ${out ? "out" : ""}`} onPointerDown={e => { if (e.target === e.currentTarget) close(); }}>
    <section ref={box} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      <Seat className="perch" />
      <button className="x" aria-label={t("close")} onClick={close}><Icon n="close" /></button>
      {typeof children === "function" ? children(close) : children}
    </section>
  </div>, document.querySelector(".app")!);
}

/** A page to read and change things, in a calm clearing. */
export function Page({ title, back, children }: { title: string; back: Screen; children: ReactNode }) {
  const { t, go, scene, fly } = useApp(), top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { void scene.to({ dim: 1, camp: 0 }, 420); }, [scene]);
  useEffect(() => fly.sit(() => { const r = top.current?.getBoundingClientRect(), edge = Math.min(scene.W, 480) / 2 - 46; return { x: scene.W / 2 + (document.dir === "rtl" ? -edge : edge), y: r ? r.top + r.height / 2 : 60 }; }), [fly, scene]);
  return <div className="col page">
    <div className="top"><button className="bare" aria-label={t("back")} onClick={() => go(back)}><Icon n="back" /></button></div>
    <h1 ref={top}>{title}</h1>{children}
  </div>;
}

/** A box that changes height smoothly when its content does. */
export function Smooth({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const inner = useRef<HTMLDivElement>(null), [h, setH] = useState<number>();
  useEffect(() => { const el = inner.current!, see = new ResizeObserver(() => setH(el.offsetHeight)); see.observe(el); return () => see.disconnect(); }, []);
  return <div className={`smooth ${className}`} style={{ height: h }} onClick={onClick}><div ref={inner} className="inner">{children}</div></div>;
}

export function Stepper({ value, unit, step = 1, min = 0, max = 400, onChange, label }: { value: number; unit?: string; step?: number; min?: number; max?: number; onChange: (n: number) => void; label: string }) {
  const { t } = useApp();
  return <div className="stepper" role="group" aria-label={label}>
    <button aria-label={t("less")} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Icon n="minus" /></button>
    <output><b>{value}</b>{unit && <span>{unit}</span>}</output>
    <button aria-label={t("more")} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><Icon n="plus" /></button>
  </div>;
}

export function Chips<V extends string | number>({ label, of, on, onPick }: { label: string; of: [V, string][]; on: V[]; onPick: (v: V) => void }) {
  return <div className="chips" role="group" aria-label={label}>{of.map(([v, text]) => <button key={v} className="chip" aria-pressed={on.includes(v)} onClick={() => onPick(v)}>{text}</button>)}</div>;
}

export function TrackPicker({ value, onPick }: { value: Place; onPick: (p: Place) => void }) {
  const { t } = useApp();
  return <div className="tracks">{(["gym", "home"] as const).map(p => <button key={p} className="track" aria-pressed={value === p} onClick={() => onPick(p)}>
    <span className="mark"><Icon n={p} size={28} /></span><span><b>{t(p)}</b><small>{pieces(t(`${p}_sub` as Key)).map((x, i) => <Fragment key={x}>{i > 0 && " "}<span className="whole">{x}</span></Fragment>)}</small></span></button>)}</div>;
}

export function DayPicker({ value, onChange }: { value: number[]; onChange: (d: number[]) => void }) {
  const { t } = useApp(), short = dayLetters([0, 1, 2, 3, 4, 5, 6].map(d => t(`wd${d}` as Key)));
  return <div className="days" role="group" aria-label={t("train_days")}>{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} className="dayb" aria-pressed={value.includes(d)} aria-label={t(`wd${d}` as Key)}
    onClick={() => { const next = value.includes(d) ? value.filter(x => x !== d) : [...value, d].sort(); if (next.length) onChange(next); }}>{short[d]}</button>)}</div>;
}

/** What someone said, whichever way their language runs. */
export const Quote = ({ children }: { children: string }) => <>“<bdi>{curl(children)}</bdi>”</>;

/** What Jugnu keeps in mind about you. A tap forgets it. */
export function Facts({ list }: { list: Fact[] }) {
  const { up, t } = useApp();
  return <>{list.map(f => <span className="fact" key={f.en}><bdi>{curl(f.text)}</bdi><button aria-label={`${t("forget")}: ${f.text}`} onClick={() => up(o => ({ ...o, facts: o.facts.filter(x => x.en !== f.en) }))}><Icon n="close" size={16} /></button></span>)}</>;
}

export function LangList({ value, onPick }: { value: string; onPick: (code: string) => void }) {
  const list = useRef<HTMLDivElement>(null), { wide } = useApp();
  // an edge fades only while there is more behind it, and never over a whole row
  const edges = () => { const el = list.current!, most = Math.min(44, el.clientHeight * .15), set = (k: string, left: number) => el.style.setProperty(k, `${Math.max(0, Math.min(most, left))}px`); set("--above", el.scrollTop); set("--below", el.scrollHeight - el.clientHeight - el.scrollTop); };
  // your language is in view, even if it is the last one: when the list opens, when its words arrive a moment later, and when you turn the phone
  useEffect(() => { const el = list.current!, me = el.querySelector<HTMLElement>("[aria-pressed=true]"); if (!me) return edges(); const top = me.offsetTop - el.scrollTop; if (top < 0 || top + me.offsetHeight > el.clientHeight - 30) el.scrollTop = me.offsetTop - Math.max(3, (el.clientHeight - me.offsetHeight) / 2); edges(); }, [value, wide]);
  return <div className="langs" ref={list} onScroll={edges}>{LANGS.map(l => <button key={l.code} lang={webCode(l.code)} className="langb" aria-pressed={value === l.code} onClick={() => onPick(l.code)}><b dir={l.rtl ? "rtl" : "ltr"}>{curl(l.name)}</b>{l.name !== l.en && <small lang="en" dir="ltr">{l.en}</small>}</button>)}</div>;
}
