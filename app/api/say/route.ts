import { dayKey } from "@/lib/dates";
import { makeGuard } from "@/lib/guard";
import { loadWords } from "@/lib/i18n";
import { LANGS } from "@/lib/langs";
import { lineFor } from "@/lib/lines";
import { sampleOnly, speak } from "@/lib/sarvam";

const allow = makeGuard(1e6, Number(process.env.DAILY_LINES) || 300), kept = new Map<string, Buffer>();
/** Our own fixed lines in the languages we haven't recorded yet. Each is made once and then cached for a year. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, l = LANGS.find(x => x.code === q.get("l")), key = q.get("k") ?? "", id = `${l?.code} ${key}`;
  const line = l && lineFor(key, l, await loadWords(l.code), l.jugnu); if (!l || !line) return new Response(null, { status: 204 });
  let mp3 = kept.get(id);
  if (!mp3) { if (sampleOnly() || !allow("all", dayKey())) return new Response(null, { status: 204 }); const made = await speak(line.text, l, line.speaker); if (!made) return new Response(null, { status: 204 }); mp3 = Buffer.from(made, "base64"); kept.set(id, mp3); }
  return new Response(new Uint8Array(mp3), { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
