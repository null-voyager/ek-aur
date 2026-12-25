import { addDays, dayDiff, weekday } from "./dates.ts";
import type { Day, Log } from "./plan.ts";
import type { Place } from "./moves.ts";
import type { Fact } from "./talk.ts";

/** Today's trail. "deal" is the case it pays for: five minutes at home instead of the full workout. */
export type Today = Day & { date: string; deal?: { text: string; audio?: string } };

/** One hearing. It covers every planned day that was missed since the last workout. */
export type Case = { days: string[]; on: string; result: "dismissed" | "paid" | "lost"; text: string; audio?: string; health?: boolean };
export type Turn = { me: boolean; text: string; food?: string[] };
export type State = {
  v: 2; lang: string | null; place: Place; days: number[]; began: string | null; streak: number; best: number;
  log: Log[]; cases: Case[]; facts: Fact[]; day: Today | null;
};
const MAX_RECORDINGS = 6;
export const fresh = (): State => ({ v: 2, lang: null, place: "gym", days: [1, 2, 4, 5], began: null, streak: 0, best: 0, log: [], cases: [], facts: [], day: null });

export const isPlanned = (days: number[], day: string) => days.includes(weekday(day));
export function nextPlanned(days: number[], from: string): string {
  for (let i = 1; i <= 7; i++) { const d = addDays(from, i); if (isPlanned(days, d)) return d; }
  return addDays(from, 1);
}

/** Planned days that went by without a workout or a hearing. Today is never missed until it is over. */
export function missedDays(s: State, today: string): string[] {
  const kept = [...s.log.map(l => l.day), ...s.cases.flatMap(c => c.days)].sort().at(-1);
  if (!s.streak || !kept) return [];
  const out: string[] = [];
  for (let d = addDays(kept, 1); dayDiff(d, today) > 0; d = addDays(d, 1)) if (isPlanned(s.days, d)) out.push(d);
  return out;
}
/** Nothing breaks until you've been heard, so a case simply waits. */
export const openCase = (s: State, today: string): { days: string[] } | null => { const days = missedDays(s, today); return days.length ? { days } : null; };

export function settle(s: State, c: Case): State {
  const { audio, health, ...rest } = c; // when it was about health we keep no words, no recording, and not even that it was about health
  const kept: Case = health ? { ...rest, text: "" } : audio ? { ...rest, audio } : rest;
  const cases = [...s.cases, kept]; let n = 0;
  for (let i = cases.length - 1; i >= 0; i--) if (cases[i].audio && ++n > MAX_RECORDINGS) { const { audio: _, ...x } = cases[i]; cases[i] = x; }
  return { ...s, cases, best: Math.max(s.best, s.streak), streak: c.result === "lost" ? 0 : s.streak };
}

/** What to write down about a workout: only the stops where something was really done. */
export const logOf = (d: Today): Log => ({ day: d.date, place: d.place, minutes: d.minutes, stops: d.stops.filter(x => x.did.length).map(({ move, kg, target, did, oneMore }) => ({ move, target, did, ...(kg === undefined ? {} : { kg }), ...(oneMore ? { oneMore } : {}) })) });

/** Every workout grows a tree. The streak counts planned days, and the very first workout. */
export function finish(s: State, l: Log): State {
  const again = s.log.some(x => x.day === l.day), counts = !again && (isPlanned(s.days, l.day) || !s.streak), streak = s.streak + (counts ? 1 : 0);
  return { ...s, log: [...s.log, l].slice(-400), streak, best: Math.max(s.best, streak), day: null };
}

/** A new day begins. A workout left halfway still counts, unless it was only the warm-up. */
export function roll(s: State, today: string): State {
  if (!s.day || dayDiff(s.day.date, today) <= 0) return s;
  return s.day.stops.some(x => !x.warm && x.did.length) ? finish(s, logOf(s.day)) : { ...s, day: null };
}

export type Where = "washed" | "trail" | "done" | "excused" | "rest";
export function whereAmI(s: State, today: string): Where {
  if (openCase(s, today)) return "washed";
  if (s.day?.date === today) return "trail";
  if (s.log.some(l => l.day === today)) return "done";
  if (s.cases.some(c => c.days.includes(today))) return "excused";
  return isPlanned(s.days, today) ? "trail" : "rest";
}
