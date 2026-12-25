import en from "./i18n/en.json";
import { weekday, toDate } from "./dates";
import { getFood } from "./foods";
import { getMove, type Muscle } from "./moves";
import { LANGS } from "./langs";
import { curl, plainDate } from "./scripts";

export type Key = keyof typeof en;
export type Dict = Partial<Record<string, string>>;
const FILES: Record<string, () => Promise<{ default: Dict }>> = {
  "hi-IN": () => import("./i18n/hi.json"), "bn-IN": () => import("./i18n/bn.json"), "ta-IN": () => import("./i18n/ta.json"), "te-IN": () => import("./i18n/te.json"), "mr-IN": () => import("./i18n/mr.json"), "gu-IN": () => import("./i18n/gu.json"), "kn-IN": () => import("./i18n/kn.json"), "ml-IN": () => import("./i18n/ml.json"), "pa-IN": () => import("./i18n/pa.json"), "od-IN": () => import("./i18n/od.json"),
  "as-IN": () => import("./i18n/as.json"), "ur-IN": () => import("./i18n/ur.json"), "ne-IN": () => import("./i18n/ne.json"), "mai-IN": () => import("./i18n/mai.json"), "kok-IN": () => import("./i18n/kok.json"), "doi-IN": () => import("./i18n/doi.json"), "sa-IN": () => import("./i18n/sa.json"), "sd-IN": () => import("./i18n/sd.json"), "ks-IN": () => import("./i18n/ks.json"), "brx-IN": () => import("./i18n/brx.json"), "sat-IN": () => import("./i18n/sat.json"), "mni-IN": () => import("./i18n/mni.json"),
};
const got = new Map<string, Dict>([["en-IN", en]]);
export async function loadWords(code: string): Promise<Dict> {
  const had = got.get(code); if (had) return had;
  const d = await FILES[code]?.().then(m => m.default).catch(() => null); if (!d) return en;
  got.set(code, d); return d;
}

/** Sarvam writes Odia as "od", the web writes it as "or". */
export const webCode = (code: string) => (code === "od-IN" ? "or-IN" : code);

export function makeT(dict: Dict, code: string) {
  const jugnu = LANGS.find(l => l.code === code)?.jugnu ?? "Jugnu";
  const t = (k: Key, v: Record<string, string | number> = {}) => curl(dict[k] || en[k]).replace(/\{(\w+)\}/g, (_, x: string) => String(x === "jugnu" ? jugnu : x === "sarvam" ? "Sarvam AI" : v[x] ?? ""));
  return Object.assign(t, {
    move: (id: string) => curl(dict[`m_${id}`] || getMove(id)?.name || id),
    cue: (id: string) => curl(dict[`c_${id}`] || (dict === en || !dict.hello ? getMove(id)?.cue : "") || ""),
    food: (id: string) => curl(dict[`f_${id}`] || getFood(id)?.name || id),
    day: (k: string) => t(`wd${weekday(k)}` as Key),
    muscle: (m: Muscle) => t(`mu_${m}` as Key),
    /** The day and the month. Give it today as well, and a date from another year says which one. */
    date: (k: string, today = k) => { const d = toDate(k), tag = `${webCode(code)}-u-nu-latn`, year = k.slice(0, 4) !== today.slice(0, 4); return plainDate(Intl.DateTimeFormat.supportedLocalesOf(tag).length ? d.toLocaleDateString(tag, { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) }) : "M", d, code, year); },
  });
}
export type T = ReturnType<typeof makeT>;
