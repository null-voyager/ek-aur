"use client";
import { useEffect, useRef, useState } from "react";
import type { Excuse, Lang } from "@/lib/state";
import type { T } from "@/lib/content";
import type { Verdict } from "@/lib/verdict";
import { playSrc, say } from "@/lib/voice";
import { Gullu, Mic } from "./Art";
import { Move } from "./Move";

type Res = { text: string; verdict: Verdict; repeat: boolean; line: string; voice?: string };
const MAX = 15;
const toUrl = (b: Blob) => new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });

export function ExcuseCall({ lang, streak, past, onExcuse, onSaved, onRest, onSkip }: { lang: Lang; streak: number; past: Excuse[];
  onExcuse: (e: Omit<Excuse, "day" | "uses">) => void; onSaved: () => void; onRest: () => void; onSkip: () => void }) {
  const t = (x: T) => x[lang === "hi" ? 0 : 1];
  const [st, setSt] = useState<"idle" | "rec" | "wait" | "verdict" | "squats">("idle");
  const [left, setLeft] = useState(MAX), [res, setRes] = useState<Res | null>(null), [err, setErr] = useState(""), [typing, setTyping] = useState(false), [text, setText] = useState("");
  const rec = useRef<MediaRecorder | null>(null), old = useRef(past), dead = useRef(false);
  useEffect(() => { dead.current = false; return () => { dead.current = true; if (rec.current?.state === "recording") rec.current.stop(); }; }, []);
  useEffect(() => {
    if (st !== "rec") return;
    if (left === 0) { rec.current?.stop(); return; }
    const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id);
  }, [st, left]);

  async function send(audio?: Blob) {
    setSt("wait"); setErr("");
    const f = new FormData(); f.set("lang", lang); f.set("past", JSON.stringify(old.current.map(e => e.text)));
    if (audio) f.set("audio", audio); else f.set("text", text);
    try {
      const r = await fetch("/api/excuse", { method: "POST", body: f }), j = await r.json();
      if (dead.current) return;
      if (!r.ok) throw new Error(j.error);
      setRes(j); setSt("verdict");
      if (j.verdict !== "rest") onExcuse({ text: j.text, verdict: j.verdict, audio: audio && await toUrl(audio) });
      if (j.verdict === "rest") say("rest", lang); else if (j.voice) playSrc(j.voice);
    } catch (e) {
      if (dead.current) return;
      const m = (e as Error).message;
      setErr(m === "limit" ? t(["Aaj ki limit ho gayi. Squats karke streak bacha lo.", "Today's limit is reached. You can still save your streak with squats."])
        : m === "unheard" ? t(["Kuch sunai nahi diya. Phir se bolo.", "I couldn't hear anything. Try again."])
        : t(["Gullu tak baat nahi pahunchi. Phir se try karo.", "Couldn't reach Gullu. Please try again."]));
      setSt("idle"); setLeft(MAX);
    }
  }
  async function record() {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4"].find(x => MediaRecorder.isTypeSupported(x));
      const m = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32000 }), parts: Blob[] = [];
      m.ondataavailable = e => parts.push(e.data);
      m.onstop = () => { stream.getTracks().forEach(x => x.stop()); if (!dead.current) send(new Blob(parts, { type: (m.mimeType || "audio/webm").split(";")[0] })); };
      rec.current = m; m.start(); setLeft(MAX); setSt("rec");
    } catch { setErr(t(["Mic nahi mila. Likh ke batao.", "No microphone access. Type it instead."])); setTyping(true); }
  }
  const exhibit = res?.repeat ? [...old.current].reverse().find(e => e.audio) : undefined;

  if (st === "squats") return <main className="lesson"><div className="mid">
    <Move move="squat" reps={10} tip={["Sazaa: das squats. Streak ke liye!", "Your sentence: ten squats. For the streak!"]} lang={lang} onDone={() => { say("saved", lang); onSaved(); }} /></div>
    <button className="pain" onClick={onRest}>{t(["Dard ho raha hai? Yahin ruk jao", "In pain? Stop here"])}</button></main>;
  return <main className="lesson"><div className="mid ctr">
    <Gullu mood={res?.verdict === "rest" ? "care" : res?.verdict === "freeze" ? "happy" : "stern"} />
    {st === "verdict" && res ? <>
      <p className="note">“{res.text}”</p>
      <h1>{res.verdict === "rest" ? t(["Aaj aaram", "Rest day"]) : res.verdict === "freeze" ? t(["Bahana manzoor", "Excuse accepted"]) : t(["Bahana khaarij!", "Excuse rejected!"])}</h1>
      <p>{res.line}</p>
      {exhibit && <button className="btn plain" onClick={() => playSrc(exhibit.audio!)}>{t(["Saboot suno: tumhara purana bahana", "Play the evidence: your old excuse"])}</button>}
    </> : <>
      <h1>{t(["Kahan the?", "Where were you?"])}</h1>
      <p>{t([`${streak} din ki streak khatre mein hai. Apni zubaan mein bahana batao.`, `Your ${streak} day streak is at risk. Give your excuse in any language.`])}</p>
      {err && <p role="alert" className="note bad">{err}</p>}
      {st === "wait" ? <p role="status">{t(["Gullu soch raha hai…", "Gullu is thinking…"])}</p> : typing && st === "idle" ?
        <form className="row" onSubmit={e => { e.preventDefault(); if (text.trim()) send(); }}>
          <input className="typed" autoFocus maxLength={300} value={text} onChange={e => setText(e.target.value)} aria-label={t(["Tumhara bahana", "Your excuse"])} placeholder={t(["Baarish ho rahi thi…", "It was raining…"])} />
          <button className="btn" disabled={!text.trim()}>{t(["Bhejo", "Send"])}</button></form> : <>
        <button className={`mic ${st === "rec" ? "on" : ""}`} aria-label={st === "rec" ? t(["Bas, ho gaya", "Stop"]) : t(["Bolna shuru karo", "Start talking"])} onClick={() => st === "rec" ? rec.current?.stop() : record()}><Mic /></button>
        <p>{st === "rec" ? t([`Bolo… ${left}s. Ho jaye toh dabao.`, `Go on… ${left}s. Tap when done.`]) : t(["Dabao aur bolo", "Tap and talk"])}</p></>}
    </>}</div>
    {st === "verdict" && res ? (res.verdict === "sentence" ? <button className="btn" onClick={() => setSt("squats")}>{t(["10 squats, streak bachao", "10 squats to save it"])}</button>
      : <button className="btn" onClick={res.verdict === "rest" ? onRest : onSaved}>{t(["Shukriya Gullu", "Thanks, Gullu"])}</button>)
    : st === "idle" && <div className="row">
        {!typing && <button className="btn plain" onClick={() => setTyping(true)}>{t(["Likh ke batao", "Type instead"])}</button>}
        {err && <button className="btn" onClick={() => setSt("squats")}>{t(["10 squats, streak bachao", "10 squats to save it"])}</button>}
        <button className="pain" style={{ color: "var(--soft)" }} onClick={onSkip}>{t(["Streak jaane do", "Let the streak go"])}</button></div>}
  </main>;
}
