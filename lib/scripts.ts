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
/** Some phones don't know the months in every language and write "M12 8". Then it is just 8/12. */
export const plainDate = (written: string, d: Date, code: string, year = false) => (/[A-Za-z]/.test(written) && !code.startsWith("en") ? `${d.getDate()}/${d.getMonth() + 1}${year ? `/${d.getFullYear()}` : ""}` : written);
