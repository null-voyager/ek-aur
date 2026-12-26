/** The writing system of every language, by the first part of its code. */
export const SCRIPT: Record<string, string> = { hi: "Devanagari", mr: "Devanagari", ne: "Devanagari", mai: "Devanagari", kok: "Devanagari", doi: "Devanagari", sa: "Devanagari", brx: "Devanagari", bn: "Bengali", as: "Bengali", ta: "Tamil", te: "Telugu", gu: "Gujarati", kn: "Kannada", ml: "Malayalam", pa: "Gurmukhi", od: "Oriya", ur: "Arabic", sd: "Devanagari", ks: "Arabic", sat: "Ol_Chiki", mni: "Meetei_Mayek", en: "Latin" };

/** The gaps for names and numbers, in order, like "{a},{b}". Any other bracket shows up here too, so a stray one never gets through. */
export const holes = (s: string) => (s.match(/\{[^{}]*\}?|\}/g) ?? []).sort().join();
/** Is every letter written in the script of this language? */
export function ownScript(two: string, s: string): boolean {
  const own = new RegExp(`\\p{Script_Extensions=${SCRIPT[two]}}|\\p{Script=Inherited}|\\p{Script=Common}`, "u");
  return [...s.replace(/\{\w+\}/g, "")].every(c => !/[\p{L}\p{M}]/u.test(c) || own.test(c));
}
/** One look for numbers in every language: 0 to 9. */
export const digits = (s: string) => s.replace(/\p{Nd}/gu, c => { let z = c.codePointAt(0)!; while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && c.codePointAt(0)! - z < 9) z--; return String(c.codePointAt(0)! - z); });
/** The day and its month, on one line. Give it today as well, and a date from another year says which one. With our own names: browsers don't know the months in half of our languages. */
export function dateOf(t: (key: string, v?: Record<string, string | number>) => string, k: string, today = k): string {
  const [y, m, d] = k.split("-").map(Number), day = t("on_day", { d, m: t(`mo${m}`) }).replace(" ", "\u00a0");
  return k.slice(0, 4) === today.slice(0, 4) ? day : t("on_year", { day, y });
}
/** The comma of this language, and short facts side by side. What isn't there is left out. */
export const comma = (code: string) => (SCRIPT[code.split("-")[0]] === "Arabic" ? "، " : ", ");
export const listed = (code: string, ...x: (string | false | undefined)[]) => x.filter(Boolean).join(comma(code));
/** The facts of such a line, each with its comma. The screen breaks between them, never inside one. */
export const pieces = (s: string) => s.replace(/([,،]) /g, "$1\n").split("\n");
/** "45 minutes" never breaks after the 45. */
export const together = (s: string) => (/^\{n\} \S+$/.test(s) ? s.replace(" ", "\u00a0") : s);
/** One very long word, as there are many in Tamil or Malayalam. Its text gets smaller letters, so that it stays in one piece. */
export const longWord = (s: string) => /[^\s-]{15}/.test(s);
/** The days as in a calendar: the first letter with everything that hangs on it. Browsers only know this for a few languages. Where three days would look the same, two letters. */
export function dayLetters(names: string[]): string[] {
  const start = (n: number) => names.map(w => (w.match(/(?:\P{M}\p{M}*[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D])*\P{M}[\p{M}\p{Lm}]*/gu) ?? [w]).slice(0, n).join("")), one = start(1);
  return one.some(a => one.filter(b => b === a).length > 2) ? start(2) : one;
}
/** Text that is too long ends after its last whole sentence, or else after a whole word. */
export function cut(s: string, n: number): string {
  if (s.length <= n) return s; const end = Math.max(0, ...[...s.matchAll(/[.!?।॥۔؟᱾꯫]["”’]?(?=\s)/g)].map(m => m.index + m[0].length).filter(i => i <= n)); if (end > n / 3) return s.slice(0, end);
  const part = s.slice(0, n), space = part.lastIndexOf(" "); return `${part.slice(0, space > 0 ? space : n - 1).replace(/[\s,;:]+$/, "")}…`;
}
/** Straight quotes and apostrophes, the way a printer would set them. Only for the screen: a voice reads the plain ones. */
export const curl = (s: string) => s.replace(/"([^"]*)"/g, "“$1”").replace(/(^|[\s(“])'(?=[A-Za-z](?:[^']|'(?=[A-Za-z]))*'(?![A-Za-z]))/g, "$1‘").replace(/'/g, "’");
