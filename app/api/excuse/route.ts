import { NextResponse } from "next/server";
import { decide } from "@/lib/verdict";
import { reply, speak, transcribe, weigh } from "@/lib/sarvam";

// Credit guard. Counters live in memory, so each server instance has its own.
const PER_IP = 8, PER_DAY = Number(process.env.DAILY_EXCUSE_LIMIT ?? 200);
let day = "", total = 0; const ips = new Map<string, number>();
function allowed(ip: string) {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; total = 0; ips.clear(); }
  const n = ips.get(ip) ?? 0;
  if (total >= PER_DAY || n >= PER_IP) return false;
  total++; ips.set(ip, n + 1); return true;
}
const REST = {
  hi: "Aaj aaram karo, streak safe hai. Seene mein dard ya saans ki dikkat ho toh turant doctor ko dikhao.",
  en: "Rest today, your streak is safe. If you have chest pain or trouble breathing, get medical help right away.",
};

export async function POST(req: Request) {
  const f = await req.formData().catch(() => null);
  const lang = f?.get("lang") === "en" ? "en" : "hi";
  const audio = f?.get("audio"), typed = String(f?.get("text") ?? "").trim().slice(0, 300);
  let past: string[] = [];
  try { past = JSON.parse(String(f?.get("past") ?? "[]")).slice(-3).map((x: unknown) => String(x).slice(0, 200)); } catch {}
  const hasAudio = audio instanceof Blob && audio.size > 0;
  if (!hasAudio && !typed) return NextResponse.json({ error: "empty" }, { status: 400 });
  if (hasAudio && audio.size > 1_000_000) return NextResponse.json({ error: "too_long" }, { status: 413 });

  if (process.env.SARVAM_MOCK === "1") { // sample responses: no paid calls
    const text = typed || "Bahar baarish ho rahi thi";
    const sick = /dard|bukhar|pain|fever|sick/i.test(text), ok = /hospital/i.test(text), repeat = past.includes(text);
    const verdict = decide(sick ? 0.97 : 0.03, ok ? 2.7 : 0.6);
    return NextResponse.json({ text, verdict, repeat, mock: true,
      line: verdict === "rest" ? REST[lang] : verdict === "freeze" ? "Theek hai, yeh sach mein zaroori tha. Streak safe!" : "Baarish bahar thi, squats toh andar hote hain! Chalo, das squats." });
  }
  if (!allowed(req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local")) return NextResponse.json({ error: "limit" }, { status: 429 });
  try {
    const text = hasAudio ? (await transcribe(audio)).trim() : typed;
    if (!text) return NextResponse.json({ error: "unheard" }, { status: 422 });
    const w = await weigh(text, past), verdict = decide(w.rest, w.valid), repeat = w.repeat > 0.6;
    // Health replies are fixed text: no jokes, no generation, no extra cost.
    if (verdict === "rest") return NextResponse.json({ text, verdict, repeat: false, line: REST[lang] });
    const line = await reply(text, verdict, repeat, lang);
    const voice = await speak(line, lang).catch(e => { console.error(e); return undefined; });
    return NextResponse.json({ text, verdict, repeat, line, voice });
  } catch (e) { console.error(e); return NextResponse.json({ error: "service" }, { status: 502 }); }
}
