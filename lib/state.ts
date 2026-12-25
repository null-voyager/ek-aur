export type Lang = "hi" | "en";
import type { Verdict } from "./verdict";
export type Excuse = { text: string; day: string; verdict: Verdict; uses: number; audio?: string };
export type State = {
  lang: Lang; xp: number; streak: number; last: string | null;
  hearts: number; heartDay: string; done: string[]; excuses: Excuse[];
};
export const MAX_HEARTS = 5;
export const MAX_EXCUSES = 6;

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const num = (k: string) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
export const dayDiff = (a: string, b: string) => num(b) - num(a);
export const addDays = (k: string, n: number) => new Date((num(k) + n) * 864e5).toISOString().slice(0, 10);

export const fresh = (today: string): State =>
  ({ lang: "hi", xp: 0, streak: 0, last: null, hearts: MAX_HEARTS, heartDay: today, done: [], excuses: [] });

/** Hearts refill each new day. */
export const refresh = (s: State, today: string): State =>
  s.heartDay === today ? s : { ...s, hearts: MAX_HEARTS, heartDay: today };

export const missedDay = (s: State, today: string) => !!s.last && s.streak > 0 && dayDiff(s.last, today) >= 2;

/** Protects the streak: pretend the last workout was yesterday, without adding to the count. */
export const saveStreak = (s: State, today: string): State => ({ ...s, last: addDays(today, -1) });

/** Adds an excuse to the case file. A repeat raises the old one's count and keeps its first recording. */
export function fileExcuse(s: State, e: Omit<Excuse, "uses"> & { match: number | null }): State {
  if (e.verdict === "rest") return s; // health is private, so it is never filed
  const { match, ...rest } = e;
  if (match !== null && s.excuses[match])
    return { ...s, excuses: s.excuses.map((x, i) => i === match ? { ...x, uses: x.uses + 1, day: e.day, audio: x.audio ?? e.audio } : x) };
  return { ...s, excuses: [...s.excuses, { ...rest, uses: 1 }].slice(-MAX_EXCUSES) };
}
export const topExcuse = (s: State): Excuse | undefined => [...s.excuses].sort((a, b) => b.uses - a.uses)[0];

export function complete(s: State, id: string, xp: number, today: string): State {
  const gap = s.last ? dayDiff(s.last, today) : Infinity;
  const streak = gap <= 0 ? Math.max(1, s.streak) : gap === 1 ? s.streak + 1 : 1;
  return { ...s, xp: s.xp + xp, streak, last: today, done: s.done.includes(id) ? s.done : [...s.done, id] };
}
