import "server-only";
import { dayKey } from "./dates";
import { makeGuard } from "./guard";
import { lang, type Language } from "./langs";
import { hear, sampleOnly, written } from "./sarvam";

const LIMIT = Number(process.env.DAILY_LIMIT) || 80;
const no = (error: "unheard" | "limit" | "offline", status: number) => Response.json({ error }, { status });

/** The front desk for everything people say: checks the size, counts the cost, and turns sound into words. */
export function desk(perPerson: number, share: number, answer: (said: { text: string; meaning: string }, body: Record<string, unknown>, l: Language) => Promise<object>) {
  const allow = makeGuard(perPerson, Math.max(1, Math.round(LIMIT * share)));
  return async (req: Request) => {
    if (sampleOnly()) return Response.json({ sample: true });
    let form: FormData, body: Record<string, unknown>; try { form = await req.formData(); body = Object(JSON.parse(String(form.get("body") ?? "{}"))); } catch { return no("offline", 400); } // Object() because the text can also be "null"
    const audio = form.get("audio"), text = String(form.get("text") ?? "").trim().slice(0, 300), l = lang(String(body.lang ?? ""));
    if (!(audio instanceof Blob && audio.size > 800 && audio.size < 900_000) && !text) return no("unheard", 422);
    const who = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "someone"; if (!allow(who, dayKey())) return no("limit", 429);
    try { const said = text ? await written(text, l) : await hear(audio as Blob, l); return said.meaning ? Response.json(await answer(said, body, l)) : no("unheard", 422); }
    catch (e) { console.error(String(e)); return no("offline", 502); }
  };
}
