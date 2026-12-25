"use client";
import { useEffect, useRef, useState } from "react";
import type { Said } from "@/lib/ask";
import { PREVIEW } from "@/lib/ask";
import type { Key } from "@/lib/i18n";
import { canRecord, record, type Recording } from "@/lib/voice";
import { Icon, useApp } from "./ui";

/** The microphone, with typing as the other way in. Used by Jugnu and by the court. */
export function Speak({ onSaid, busy, berry, hint, typing: startTyping = false }: { onSaid: (s: Said & { url?: string }) => void; busy: boolean; berry?: boolean; hint: string; typing?: boolean }) {
  const { t, fly } = useApp(), rec = useRef<Recording | null>(null), mic = useRef<HTMLButtonElement>(null), alive = useRef(true);
  const [on, setOn] = useState(false), [typing, setTyping] = useState(startTyping), [text, setText] = useState(""), [note, setNote] = useState<Key | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; rec.current?.stop(); fly.mood = "rest"; fly.level = 0; }; }, [fly]);
  useEffect(() => { if (startTyping) setTyping(true); }, [startTyping]);
  useEffect(() => {
    if (!on) return; let raf = 0, soft = 0; fly.mood = "listen";
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const l = rec.current ? rec.current.level() : 0.3 + 0.3 * Math.sin(now / 130) * Math.sin(now / 410); soft += (l - soft) * 0.25; fly.level = soft; mic.current?.style.setProperty("--lvl", soft.toFixed(2)); };
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); fly.level = 0; fly.mood = "rest"; };
  }, [on, fly]);

  const tap = async () => {
    if (busy) return; if (on) { rec.current?.stop(); return; } setNote(null);
    if (PREVIEW) { setOn(true); await new Promise(r => setTimeout(r, 1700)); if (!alive.current) return; setOn(false); onSaid({}); return; } // a page without a server can't listen, so it plays a sample
    if (!canRecord()) { setNote("no_mic"); setTyping(true); return; }
    let r: Recording; try { r = await record(); } catch { setNote("no_mic"); setTyping(true); return; }
    if (!alive.current) { r.stop(); return; } rec.current = r; setOn(true); const got = await r.done; rec.current = null; if (!alive.current) return; setOn(false);
    if (got) onSaid({ blob: got.blob, url: got.url }); else setNote("unheard");
  };
  const send = () => { const x = text.trim(); if (!x || busy) return; setText(""); setNote(null); onSaid({ text: x.slice(0, 300) }); };
  return <div>
    {typing ? <form className="typed" onSubmit={e => { e.preventDefault(); send(); }}>
      <button type="button" className="round" aria-label={hint} onClick={() => setTyping(false)}><Icon n="mic" size={26} /></button>
      <input value={text} onChange={e => setText(e.target.value)} maxLength={300} placeholder={t("type_here")} aria-label={t("type_here")} autoFocus enterKeyHint="send" />
      <button className="round" aria-label={t("send")} disabled={!text.trim() || busy} style={text.trim() ? { background: berry ? "var(--berry)" : "var(--leaf)", color: "var(--dusk)" } : undefined}><Icon n="send" /></button>
    </form> : <div className="micro"><span /><button ref={mic} className={`mic ${on ? "on" : ""} ${berry ? "berry" : ""}`} disabled={busy} aria-pressed={on} aria-label={hint} onClick={() => void tap()}><Icon n="mic" size={34} /></button>
      <button className="bare" aria-label={t("type_here")} onClick={() => setTyping(true)}><Icon n="type" /></button></div>}
    <p className="sub ctr" style={{ marginTop: 10, minHeight: 25, fontSize: 16 }} role="status">{note ? t(note) : on ? t("listening") : typing ? "" : hint}</p>
  </div>;
}
