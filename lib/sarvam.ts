import "server-only";
import type { Language } from "./langs";
import { MOVES } from "./moves";
import { digits } from "./scripts";

const BASE = "https://api.sarvam.ai";
async function call(path: string, init: RequestInit) {
  const r = await fetch(BASE + path, { ...init, signal: AbortSignal.timeout(25000), headers: { ...init.headers, "api-subscription-key": process.env.SARVAM_API_KEY ?? "" } });
  if (!r.ok) throw new Error(`Sarvam ${path} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const json = (path: string, body: unknown) => call(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

/** Without a key, or with SARVAM_MOCK=1, the app uses its own sample answers and nothing is paid. */
export const sampleOnly = () => process.env.SARVAM_MOCK === "1" || !process.env.SARVAM_API_KEY;

/** Words people really say in a gym, so Saaras expects them. */
const HINTS = JSON.stringify([...MOVES.filter(m => m.place === "gym").map(m => m.name), "Jugnu", "Adalat", "streak", "one more rep"].slice(0, 50));
/** Saaras: speech to text. "text" is shown on screen, "meaning" is what the models read. */
export async function hear(audio: Blob, l: Language): Promise<{ text: string; meaning: string }> {
  const type = audio.type.split(";")[0] || "audio/webm", end = type.includes("mp4") ? "mp4" : type.includes("wav") ? "wav" : type.includes("mpeg") ? "mp3" : "webm";
  const listen = async (mode: string) => { const f = new FormData(); f.set("model", "saaras:v4"); f.set("mode", mode); f.set("language_code", l.code); f.set("keyterms", HINTS); f.set("file", new Blob([audio], { type }), `said.${end}`); return digits(String((await call("/speech-to-text", { method: "POST", body: f })).transcript ?? "").trim()); };
  if (l.chat) { const text = await listen("codemix"); return { text, meaning: text }; }
  const [text, meaning] = await Promise.all([listen("transcribe"), listen("translate")]); return { text, meaning };
}

/** Sarvam Translate carries words into the 12 languages that 105B doesn't write well. */
export const translate = async (text: string, from: string, to: string): Promise<string> => (text ? digits(String((await json("/translate", { model: "sarvam-translate:v1", mode: "formal", input: text.slice(0, 2000), source_language_code: from, target_language_code: to })).translated_text ?? "").trim()) : "");
export const written = async (text: string, l: Language) => ({ text, meaning: l.chat ? text : await translate(text, l.code, "en-IN") });

type Turn = { me: boolean; text: string };
/** Sarvam 105B. Empty lines end the answer, because now and then it gets lost in them. */
async function write(system: string, turns: Turn[], more: object): Promise<string> {
  const r = await json("/v2/chat/completions", { model: "sarvam-105b-conversations", max_tokens: 420, temperature: 0.4, messages: [{ role: "system", content: system }, ...turns.map(t => ({ role: t.me ? "user" : "assistant", content: t.text }))], ...more });
  return digits(String(r.choices?.[0]?.message?.content ?? ""));
}
/** An answer only in the shape we ask for. If it comes out broken, we ask once more. */
export async function converse(system: string, turns: Turn[], schema: object, tries = 2): Promise<unknown> {
  const said = await write(system, turns, { response_format: { type: "json_schema", json_schema: schema }, stop: ["\n\n", "\n \n", "\n  \n", "\n\t"] });
  try { return JSON.parse(said); } catch { return tries > 1 ? converse(system, turns, schema, tries - 1) : null; }
}
/** Plain words. */
export const compose = (system: string, said: string) => write(system, [{ me: true, text: said }], {});

/** Sarvam Prism: several small questions about one text, answered with numbers. */
export async function weigh(said: string, questions: object) {
  const { answers: a } = await json("/v2/systemone", { model: "sarvam-prism", state: { situation: "A person says why they missed, or want to skip, a workout", they_said: said }, questions });
  return { rest: Number(a?.rest?.noul), helpless: Number(a?.helpless?.score), repeat: a?.repeat as { choice: string; confidence: number } | undefined };
}

/** Bulbul: speech, as an mp3. Null where there is no voice, or when it fails, because the words are on screen anyway. */
export async function speak(text: string, l: Language, speaker = l.voice): Promise<string | null> {
  if (!speaker || !text) return null;
  try { return String((await json("/text-to-speech", { text, model: "bulbul:v4-flash", speaker, language_code: l.code, output_audio_codec: "mp3" })).audios?.[0] ?? "") || null; } catch (e) { console.error(String(e)); return null; }
}
export const asLink = (mp3: string | null) => (mp3 ? `data:audio/mpeg;base64,${mp3}` : undefined);
