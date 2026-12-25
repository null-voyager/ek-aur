// Records our fixed lines with Sarvam Bulbul and keeps them in public/voice, so nothing is ever paid for twice.
//   npm run voices                      what is missing, and about what it costs
//   npm run voices -- --pay             record it, for Hindi and English
//   npm run voices -- --pay --only=ta,bn
// Languages that aren't recorded here still speak: the server makes each line once, the first time somebody needs it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LANGS } from "../lib/langs.ts";
import { LINES, lineFor } from "../lib/lines.ts";

const pay = process.argv.includes("--pay"), only = (process.argv.find(x => x.startsWith("--only="))?.slice(7) ?? "hi,en").split(","), root = new URL("../", import.meta.url);
const list = new URL("lib/voices.json", root), saved = JSON.parse(readFileSync(list, "utf8")), keep = () => writeFileSync(list, `{\n${Object.entries(saved).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);

for (const l of LANGS.filter(l => only.includes(l.code.split("-")[0]))) {
  const words = JSON.parse(readFileSync(new URL(`lib/i18n/${l.code.split("-")[0]}.json`, root), "utf8")), dir = new URL(`public/voice/${l.code}/`, root); mkdirSync(dir, { recursive: true });
  const has = k => existsSync(new URL(`${k}.mp3`, dir)), todo = LINES.filter(k => !has(k)).map(k => ({ k, ...lineFor(k, l, words, l.jugnu) })).filter(x => x.text), chars = todo.reduce((a, x) => a + x.text.length, 0);
  console.log(`${l.en}: ${todo.length} lines to record, ${chars} characters, about ₹${((chars * 2) / 1000).toFixed(2)}`);
  while (pay && todo.length) await Promise.all(todo.splice(0, 4).map(async ({ k, text, speaker }) => {
    const r = await fetch("https://api.sarvam.ai/text-to-speech", { method: "POST", headers: { "content-type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY ?? "" }, body: JSON.stringify({ text, model: "bulbul:v4-flash", speaker, language_code: l.code, output_audio_codec: "mp3" }) }), mp3 = r.ok ? (await r.json()).audios?.[0] : "";
    if (mp3) writeFileSync(new URL(`${k}.mp3`, dir), Buffer.from(mp3, "base64")); else console.log(`  ${k} failed: ${r.status}`);
  }));
  saved[l.code] = LINES.filter(has); if (pay || saved[l.code].length) keep();
}
