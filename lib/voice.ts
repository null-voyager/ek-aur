/** Everything to do with sound in the browser: playing lines, recording you, and small wooden knocks. */
import saved from "./voices.json" with { type: "json" };
import type { Language } from "./langs";

/** Where to find one of our own lines: saved in the repo, or made once by the server. Nothing where there is no voice. */
export function line(l: Language, key: string): string | undefined {
  const still = process.env.NEXT_PUBLIC_PREVIEW === "1"; if ((saved as Record<string, string[]>)[l.code]?.includes(key)) return `${still ? "" : "/"}voice/${l.code}/${key}.mp3`;
  return l.voice && !still ? `/api/say?l=${l.code}&k=${key}` : undefined;
}
let ac: AudioContext | null = null, meter: AnalyserNode | null = null, out: GainNode | null = null, now: AudioBufferSourceNode | null = null; const kept = new Map<string, Promise<AudioBuffer | null>>();
export let quiet = false; export const setQuiet = (q: boolean) => { quiet = q; if (q) hush(); };

/** Phones only allow sound after a tap, so call this from the first one. */
export function wake() {
  if (!ac) { const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return; ac = new A(); meter = ac.createAnalyser(); meter.fftSize = 512; out = ac.createGain(); out.connect(meter); meter.connect(ac.destination); }
  if (ac.state !== "running") void ac.resume().catch(() => {}); // asleep before the first tap, or after a phone call
}
const awake = () => ac?.state === "running";
const loud = (a: AnalyserNode) => { const b = new Uint8Array(a.fftSize); a.getByteTimeDomainData(b); let s = 0; for (const v of b) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / b.length) / 34); };
/** How loud the app is speaking right now, 0 to 1. */
export const speaking = () => (now && meter ? loud(meter) : 0);

const fetchSound = (src: string) => { let p = kept.get(src); if (!p) { p = fetch(src, { signal: AbortSignal.timeout?.(10000) }).then(async r => (r.ok && ac ? ac.decodeAudioData(await r.arrayBuffer()) : null)).catch(() => null); kept.set(src, p); void p.then(b => { if (!b) kept.delete(src); }); } return p; };
export const warm = (srcs: string[]) => { if (ac) srcs.forEach(fetchSound); };
let turn = 0;
export function hush() { turn++; const n = now; now = null; try { n?.stop(); } catch { /* already over */ } }
/** Plays a file or data link and waits until it ends. False when there was nothing to play. */
export async function play(src: string | undefined, rate = 1): Promise<boolean> {
  if (!src || quiet) return false; wake(); const mine = ++turn, b = ac && (await fetchSound(src)); if (!b || !ac || !out) return false;
  if (!awake()) await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); // right after the first tap the sound is still waking up
  if (!awake() || quiet || mine !== turn) return false; // not allowed yet, or something newer came along. A line never starts late
  hush(); const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(out); now = s;
  return new Promise(done => { s.onended = () => { if (now === s) now = null; done(true); }; s.start(); setTimeout(() => done(true), (b.duration / rate) * 1000 + 400); });
}

const shapes = new Map<string, number[]>();
/** The outline of a recording, for drawing it as bars. Each value is 0 to 1. */
export async function outline(src: string, n = 30): Promise<number[]> {
  const had = shapes.get(src); if (had) return had; wake(); const b = ac && (await fetchSound(src)); if (!b) return [];
  const d = b.getChannelData(0), step = Math.floor(d.length / n), v = Array.from({ length: n }, (_, i) => { let m = 0; for (let k = i * step; k < (i + 1) * step; k += 24) m = Math.max(m, Math.abs(d[k])); return m; }), top = Math.max(0.01, ...v);
  const out = v.map(x => x / top); shapes.set(src, out); return out;
}

/** A soft knock on wood. Lower and rounder for planks. */
export function knock(low = false, bright = false) {
  if (!ac || !out || quiet || ac.state !== "running") return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(low ? 190 : bright ? 880 : 420, t); o.frequency.exponentialRampToValueAtTime(low ? 90 : bright ? 660 : 250, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(low ? 0.34 : 0.13, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + (low ? 0.24 : bright ? 0.6 : 0.16)); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.7);
}

/** A short buzz, for when the phone lies on the floor. Only some phones can. */
export const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } };

export const canRecord = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
export type Recording = { stop: () => void; level: () => number; done: Promise<{ blob: Blob; url: string } | null> };
/** Records until you stop talking for a moment, tap stop, or reach the limit. */
export async function record(maxMs = 29000): Promise<Recording> {
  wake(); hush(); const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const close = () => stream.getTracks().forEach(t => t.stop()), bits: Blob[] = []; let rec: MediaRecorder, a: AnalyserNode, src: MediaStreamAudioSourceNode;
  try {
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t)); rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24000 });
    a = ac!.createAnalyser(); a.fftSize = 512; src = ac!.createMediaStreamSource(stream); src.connect(a);
  } catch (e) { close(); throw e; } // never leave the microphone open
  let lvl = 0, heard = 0, silent = 0, t0 = performance.now(), prev = t0; const stop = () => { if (rec.state !== "inactive") rec.stop(); };
  const watch = setInterval(() => { const t = performance.now(), dt = t - prev; prev = t; lvl = loud(a); if (lvl > 0.09) { heard += dt; silent = 0; } else silent += dt; if ((heard > 350 && silent > 1700) || silent > 8000 || t - t0 > maxMs) stop(); }, 60);
  const done = new Promise<{ blob: Blob; url: string } | null>(ok => { rec.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; rec.onstop = () => { clearInterval(watch); close(); src.disconnect(); if (heard < 250 || !bits.length) return ok(null); const blob = new Blob(bits, { type: rec.mimeType || "audio/webm" }), r = new FileReader(); r.onload = () => ok({ blob, url: String(r.result) }); r.onerror = () => ok(null); r.readAsDataURL(blob); }; });
  rec.start(); return { stop, level: () => lvl, done };
}
