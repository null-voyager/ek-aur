import { addDays, dayDiff, weekday } from "./dates.ts";
import { USUAL, makeDay, type Day, type Log } from "./plan.ts";
import { MUSCLES, getMove, type Place } from "./moves.ts";
import type { Fact } from "./talk.ts";

/** Today's trail. "deal" is the case it pays for: five minutes at home instead of the full workout. */
export type Today = Day & { date: string; deal?: { text: string; audio?: string } };

/** One hearing. It covers every planned day that was missed since the last workout. */
export type Case = { days: string[]; on: string; result: "dismissed" | "paid" | "lost"; text: string; audio?: string; health?: boolean };
export type Turn = { me: boolean; text: string; food?: string[] };
export type State = {
  v: 2; lang: string | null; place: Place; days: number[]; began: string | null; streak: number; best: number;
  /** The day your training days were last changed. They never count for the time before. */
  since?: string;
  quiet?: boolean; // no sound
  met?: boolean;   // you've talked to Jugnu before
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
  const out: string[] = [], first = addDays(kept, 1);
  for (let d = s.since && s.since > first ? s.since : first; dayDiff(d, today) > 0; d = addDays(d, 1)) if (isPlanned(s.days, d)) out.push(d);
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

/** Was there real work today? A warm-up alone isn't, except on a gentle day, which is made of nothing else. */
export const worked = (d: Day | null) => !!d?.stops.some(x => x.did.length && (!x.warm || d.gentle));

/** Every workout grows a tree. The streak counts planned days, and the very first workout. */
export function finish(s: State, l: Log): State {
  const again = s.log.some(x => x.day === l.day), counts = !again && (isPlanned(s.days, l.day) || !s.streak), streak = s.streak + (counts ? 1 : 0);
  return { ...s, log: [...s.log, l].slice(-5000), streak, best: Math.max(s.best, streak), day: null };
}

/** Today's trail is over: write it down, and the case it paid for. */
export function complete(s: State): State {
  if (!s.day) return s; const { date, deal } = s.day;
  return finish(deal ? settle(s, { days: [date], on: date, result: "paid", ...deal }) : s, logOf(s.day));
}

/** A new day begins. A workout left halfway still counts, unless it was only the warm-up. When the phone's clock goes back, the workout comes along. */
export function roll(s: State, today: string): State {
  const gone = s.day ? dayDiff(s.day.date, today) : 0; if (!s.day || !gone) return s;
  return gone < 0 ? { ...s, day: { ...s.day, date: today } } : worked(s.day) ? complete(s) : { ...s, day: null };
}

export const newTrail = (s: State, today: string): Today => ({ ...makeDay({ place: s.place, minutes: USUAL[s.place], log: s.log, today }), date: today });
/** Yesterday is written down, and today's trail is there if today needs one. Every change goes through here, so no screen ever waits for a trail. */
export function openDay(s: State, today: string): State { const r = roll(s, today); return r.began && !r.day && whereAmI(r, today) === "trail" ? { ...r, day: newTrail(r, today) } : r; }
/** Does today still ask for a workout? Not on rest days, and not once you've trained or the court has excused you. */
export const needed = (s: State, today: string) => isPlanned(s.days, today) && !s.log.some(l => l.day === today) && !s.cases.some(c => c.days.includes(today));

const untouched = (s: State) => !!s.day && !s.day.deal && !s.day.stops.some(x => x.did.length);
export const setPlace = (s: State, place: Place, today: string): State => ({ ...s, place, ...(untouched(s) ? { day: newTrail({ ...s, place }, today) } : {}) });
export function setDays(s: State, days: number[], today: string): State { const x = { ...s, days, since: today }; return untouched(s) && !needed(x, today) ? { ...x, day: null } : x; }

export type Where = "washed" | "trail" | "done" | "excused" | "rest";
export function whereAmI(s: State, today: string): Where {
  if (openCase(s, today)) return "washed";
  if (s.day?.date === today) return "trail";
  if (s.log.some(l => l.day === today)) return "done";
  if (s.cases.some(c => c.days.includes(today))) return "excused";
  return isPlanned(s.days, today) ? "trail" : "rest";
}

/** Reads saved data and keeps whatever is still good, so a damaged phone never locks anyone out. */
export function sane(raw: unknown): State {
  type Any = Record<string, unknown>; const is = (x: unknown): x is Any => !!x && typeof x === "object" && !Array.isArray(x), list = (x: unknown) => (Array.isArray(x) ? x : []), num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : 0);
  const base = fresh(); if (!is(raw) || raw.v !== 2) return base;
  const key = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x), place = (x: unknown): x is Place => x === "gym" || x === "home", reps = (x: unknown) => list(x).every(n => typeof n === "number" && Number.isFinite(n));
  const stop = (x: unknown) => is(x) && typeof x.move === "string" && Number.isFinite(x.target) && Array.isArray(x.did) && reps(x.did), days = [...new Set(list(raw.days).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  const log = list(raw.log).filter(l => is(l) && key(l.day) && place(l.place) && Array.isArray(l.stops) && l.stops.every(stop)) as Log[];
  const cases = list(raw.cases).filter(c => is(c) && key(c.on) && Array.isArray(c.days) && c.days.every(key) && ["dismissed", "paid", "lost"].includes(String(c.result)) && typeof c.text === "string") as Case[];
  const facts = list(raw.facts).filter(f => is(f) && typeof f.text === "string" && typeof f.en === "string") as Fact[];
  const d = raw.day, ok = is(d) && key(d.date) && place(d.place) && num(d.minutes) > 0 && [d.avoid, d.resting].every(x => Array.isArray(x) && x.every(m => MUSCLES.includes(m))) && list(d.stops).length > 0 && list(d.stops).every(x => stop(x) && getMove(x.move) && num(x.sets) > 0);
  return { ...base, lang: typeof raw.lang === "string" ? raw.lang : null, place: place(raw.place) ? raw.place : base.place, days: days.length ? days : base.days, began: key(raw.began) ? raw.began : null, streak: num(raw.streak), best: Math.max(num(raw.best), num(raw.streak)), ...(key(raw.since) ? { since: raw.since } : {}), ...(raw.quiet === true ? { quiet: true } : {}), ...(raw.met === true ? { met: true } : {}), log, cases, facts, day: ok ? (d as unknown as Today) : null };
}
