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
/** Some phones don't know the months in every language and write "M12 8". Then it is just 8/12. The day and its month stay on one line. */
export const plainDate = (written: string, d: Date, code: string, year = false) => (/[A-Za-z]/.test(written) && !code.startsWith("en") ? `${d.getDate()}/${d.getMonth() + 1}${year ? `/${d.getFullYear()}` : ""}` : written.replace(/(\d) /, "$1\u00a0"));
/** Text that is too long ends after its last whole sentence, or else after a whole word. */
export function cut(s: string, n: number): string {
  if (s.length <= n) return s; const end = Math.max(0, ...[...s.matchAll(/[.!?।॥۔؟᱾꯫]["”’]?(?=\s)/g)].map(m => m.index + m[0].length).filter(i => i <= n)); if (end > n / 3) return s.slice(0, end);
  const part = s.slice(0, n), space = part.lastIndexOf(" "); return `${part.slice(0, space > 0 ? space : n - 1).replace(/[\s,;:]+$/, "")}…`;
}
/** Straight quotes and apostrophes, the way a printer would set them. Only for the screen: a voice reads the plain ones. */
export const curl = (s: string) => s.replace(/"([^"]*)"/g, "“$1”").replace(/(^|[\s(“])'(?=[A-Za-z](?:[^']|'(?=[A-Za-z]))*'(?![A-Za-z]))/g, "$1‘").replace(/'/g, "’");
