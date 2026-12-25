// Records Gullu's fixed lines once with Bulbul. Existing files are skipped, so re-running costs nothing.
import fs from "node:fs";
const lines = JSON.parse(fs.readFileSync("lib/voice.json", "utf8"));
let chars = 0;
for (const [i, lang] of ["hi", "en"].entries()) {
  fs.mkdirSync(`public/voice/${lang}`, { recursive: true });
  for (const [key, t] of Object.entries(lines)) {
    const out = `public/voice/${lang}/${key}.mp3`;
    if (fs.existsSync(out)) continue;
    chars += t[i].length;
    if (process.argv.includes("--dry")) continue;
    const r = await fetch("https://api.sarvam.ai/text-to-speech", { method: "POST",
      headers: { "content-type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY },
      body: JSON.stringify({ text: t[i], language_code: lang + "-IN", model: "bulbul:v4-flash", speaker: "shubh_enhi_ads", output_audio_codec: "mp3" }) });
    if (!r.ok) { console.error(key, r.status, await r.text()); process.exit(1); }
    fs.writeFileSync(out, Buffer.from((await r.json()).audios[0], "base64"));
  }
}
console.log(`${chars} characters, about ₹${(chars * 2 / 1000).toFixed(2)}`);
