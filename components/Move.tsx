"use client";
import { useEffect, useRef, useState } from "react";
import { phase, repCounter, type MoveId } from "@/lib/reps";
import { MOVES, type T } from "@/lib/content";
import { say } from "@/lib/voice";
import type { Lang } from "@/lib/state";

export function Move({ move, reps, tip, lang, onDone }: { move: MoveId; reps: number; tip: T; lang: Lang; onDone: () => void }) {
  const t = (x: T) => x[lang === "hi" ? 0 : 1];
  const [mode, setMode] = useState<"ask" | "cam" | "tap">("ask");
  const [n, setN] = useState(0), [ready, setReady] = useState(false), [seen, setSeen] = useState(false), [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null), finished = useRef(false), done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    if (!n) return;
    say(reps - n === 2 && reps > 4 ? "two" : `n${Math.min(n, 10)}`, lang);
    if (n >= reps && !finished.current) { finished.current = true; const id = setTimeout(() => done.current(), 900); return () => clearTimeout(id); }
  }, [n, reps, lang]);

  useEffect(() => {
    if (mode !== "cam") return;
    let stop = false, raf = 0, stream: MediaStream | undefined, lm: { close(): void } | undefined;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } } });
        if (stop) { stream.getTracks().forEach(x => x.stop()); return; }
        const v = video.current!; v.srcObject = stream; await v.play();
        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        const files = await FilesetResolver.forVisionTasks("/mp/wasm");
        const make = (delegate: "GPU" | "CPU") => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "/mp/pose.task", delegate }, runningMode: "VIDEO", numPoses: 1 });
        const pose = await make("GPU").catch(() => make("CPU")); lm = pose;
        if (stop) { pose.close(); return; }
        setReady(true);
        const count = repCounter(); let last = -1;
        const loop = () => {
          if (stop) return;
          if (v.currentTime !== last) {
            last = v.currentTime;
            const l = pose.detectForVideo(v, performance.now()).landmarks[0];
            const ph = l ? phase(move, l, v.videoWidth / v.videoHeight) : null;
            setSeen(!!ph || !!l && l[24]?.visibility > 0.5 && l[move === "wallpush" || move === "jack" ? 16 : 28]?.visibility > 0.5);
            setN(Math.min(count(ph), reps));
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (e) { console.error(e); if (!stop) { setFailed(true); setMode("tap"); } }
    })();
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach(x => x.stop()); lm?.close(); };
  }, [mode, move, reps]);

  return <>
    <div><h1>{reps} × {t(MOVES[move])}</h1><p>{t(tip)}</p></div>
    {mode === "ask" && <div className="row">
      <button className="btn" onClick={() => { say("start", lang); setMode("cam"); }}>{t(["Camera se gino", "Count with camera"])}</button>
      <button className="btn plain" onClick={() => setMode("tap")}>{t(["Main khud tap karunga", "I'll tap each rep"])}</button>
      <p className="ctr" style={{ color: "var(--soft)", fontSize: 15 }}>{t(["Video phone se bahar nahi jaata.", "Your video never leaves your phone."])}</p>
    </div>}
    {mode === "cam" && <div className="cam"><video ref={video} playsInline muted />
      {(!ready || !seen) && <p className="hint">{!ready ? t(["Camera taiyaar ho raha hai…", "Getting the camera ready…"]) : t(["Thoda peeche jao, poori body dikhni chahiye.", "Step back so your whole body is in view."])}</p>}
      <div className="count" aria-live="polite">{n}<small>/{reps}</small></div></div>}
    {mode === "tap" && <>
      {failed && <p className="note">{t(["Camera nahi chala. Har rep pe tap karo.", "The camera didn't start. Tap once per rep instead."])}</p>}
      <button className="tap" onClick={() => setN(x => Math.min(x + 1, reps))}><span className="count">{n}<small>/{reps}</small></span>{t(["Har rep pe tap karo", "Tap for each rep"])}</button></>}
  </>;
}

export function Hold({ name, secs, tip, lang, onDone }: { name: T; secs: number; tip: T; lang: Lang; onDone: () => void }) {
  const t = (x: T) => x[lang === "hi" ? 0 : 1];
  const [left, setLeft] = useState<number | null>(null), done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (left === null) return;
    if (left === 0) { done.current(); return; }
    const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id);
  }, [left]);
  return <><div><h1>{t(name)}, {secs} {t(["second", "seconds"])}</h1><p>{t(tip)}</p></div>
    {left === null ? <button className="btn" onClick={() => { say("start", lang); setLeft(secs); }}>{t(["Shuru karo", "Start"])}</button>
      : <div className="tap" role="timer"><span className="count">{left}</span></div>}</>;
}
