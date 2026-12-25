import en from "./i18n/en.json" with { type: "json" };
import { numberWord, type Language } from "./langs.ts";

/** Our own fixed lines that can be spoken. Nothing else can be turned into speech, so nobody can spend our credits on their own text. */
export const LINES = [...Array.from({ length: 20 }, (_, i) => `n${i + 1}`), "n30", "n40", "n50", "n60", ...Object.keys(en).filter(k => /^(v|re|co)_/.test(k)), "old_rain"];
/** The words and the voice for a line. */
export function lineFor(key: string, l: Language, words: Partial<Record<string, string>>, name: string): { text: string; speaker: string } | null {
  if (!LINES.includes(key) || !l.voice || !l.cast) return null;
  const speaker = key === "old_rain" ? l.cast.you : key.startsWith("co_other") ? l.cast.other : key.startsWith("co_judge") ? l.cast.judge : l.voice;
  const n = /^n(\d+)$/.exec(key)?.[1], text = n ? numberWord(l.code, Number(n)) : (words[key] ?? "").replaceAll("{jugnu}", name).replaceAll("{n}", "23");
  return speaker && text ? { text, speaker } : null;
}
