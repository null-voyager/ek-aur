import { dayDiff } from "./dates.ts";
import { MOVES, MUSCLES, getMove, type Move, type Muscle, type Place } from "./moves.ts";

export type Goal = { move: string; kg?: number; target: number; last?: number; up?: boolean };
export type Stop = Goal & { sets: number; did: number[]; warm?: boolean; oneMore?: boolean };
export type Day = { place: Place; minutes: number; avoid: Muscle[]; resting: Muscle[]; stops: Stop[]; gentle?: boolean };
export type Log = { day: string; place: Place; minutes: number; stops: { move: string; kg?: number; target: number; did: number[]; oneMore?: boolean }[] };

export const USUAL: Record<Place, number> = { gym: 45, home: 15 };
/** More than this in one day isn't wise, and at home the exercises run out. */
export const LONGEST: Record<Place, number> = { gym: 90, home: 45 };
const RESTED = 60; // below this a muscle is left alone
const LOAD = 14, LOAD_ALSO = 5, HEAL = 25; // per set, per set as helper, per day

/** How rested each muscle is, 0 to 100. */
export function freshness(log: Log[], today: string): Record<Muscle, number> {
  const f = Object.fromEntries(MUSCLES.map(m => [m, 100])) as Record<Muscle, number>;
  const recent = log.filter(l => dayDiff(l.day, today) <= 7 && dayDiff(l.day, today) >= 0).sort((a, b) => (a.day < b.day ? -1 : 1));
  let at = recent[0]?.day;
  const heal = (to: string) => { const n = dayDiff(at, to); for (const m of MUSCLES) f[m] = Math.min(100, f[m] + n * HEAL); at = to; };
  for (const l of recent) {
    heal(l.day);
    for (const s of l.stops) { const m = getMove(s.move); if (!m || m.warm) continue;
      f[m.muscle] = Math.max(0, f[m.muscle] - s.did.length * LOAD); for (const a of m.also ?? []) f[a] = Math.max(0, f[a] - s.did.length * LOAD_ALSO); }
  }
  if (at) heal(today);
  return f;
}

const lastTime = (log: Log[], id: string) => { for (let i = log.length - 1; i >= 0; i--) { const s = log[i].stops.find(x => x.move === id && x.did.length); if (s) return s; } };

/** What to aim for. "One more" is one rep, or five seconds, or the next weight, or the next harder version if that one is free. */
export function target(m: Move, log: Log[], oneMore: boolean, free: (m: Move) => boolean = () => true): Goal {
  const l = lastTime(log, m.id), kg = l?.kg ?? m.kg, base = kg === undefined ? { move: m.id } : { move: m.id, kg }, bit = m.unit === "secs" ? 5 : 1;
  if (!l) return { ...base, target: m.from + (oneMore ? bit : 0) };
  const last = Math.max(1, Math.round(l.did.reduce((a, b) => a + b, 0) / l.did.length));
  if (!oneMore) return { ...base, target: Math.min(last, m.to), last };
  if (last + bit <= m.to) return { ...base, target: last + bit, last };
  if (m.step && kg !== undefined) return { move: m.id, kg: kg + m.step, target: m.from, up: true };
  const next = m.harder && getMove(m.harder);
  return next && free(next) ? { ...target(next, log, false), up: true } : { ...base, target: last + bit, last };
}

const cost = (s: { move: string; target: number; sets: number; warm?: boolean }) => {
  const m = getMove(s.move)!; if (s.warm) return 1.25;
  const work = (m.unit === "secs" ? s.target : s.target * 3) / 60;
  return m.place === "gym" ? s.sets * (work + 2) + 2.5 : s.sets * (work + 0.6) + 0.3;
};
export const minutesFor = (stops: Stop[]) => stops.reduce((n, s) => n + cost(s), 0);

/** The length to show. When many muscles rest there may be less to do than you asked for. */
export const lengthOf = (d: Day) => { const real = minutesFor(d.stops); return real >= d.minutes * 0.8 ? d.minutes : Math.max(5, Math.round(real / 5) * 5); };

const fits = (m: Move, place: Place) => m.place === place || m.place === "both";
/** Is a muscle that is sore part of this move, even as a helper? */
const hurts = (m: Move, avoid: Muscle[]) => avoid.includes(m.muscle) || (m.also ?? []).some(a => avoid.includes(a));
const setsFor = (m: Move, minutes: number) => (minutes <= 7 ? 1 : minutes <= 12 || (m.place === "gym" && minutes < 30) ? Math.min(2, m.sets) : m.place !== "gym" && minutes > 30 && m.sets > 2 ? m.sets + 1 : m.sets);

export function makeDay(o: { place: Place; minutes: number; avoid?: Muscle[]; log: Log[]; today: string; used?: string[]; noWarm?: boolean; noOneMore?: boolean }): Day {
  const { place, log, today } = o, minutes = Math.min(o.minutes, LONGEST[place]), avoid = [...new Set(o.avoid ?? [])], f = freshness(log, today);
  const tired = MUSCLES.filter(m => f[m] < RESTED), resting = MUSCLES.filter(m => avoid.includes(m) || tired.includes(m));
  const used = new Set(o.used ?? []), stops: Stop[] = [], most = minutes > 45 || (place === "home" && minutes > 30) ? 9 : 7;
  const put = (m: Move, warm = false) => { used.add(m.id); stops.push({ ...(warm ? { move: m.id, target: m.from } : target(m, log, false)), sets: warm ? 1 : setsFor(m, minutes), did: [], ...(warm ? { warm } : {}) }); };
  const warmups = MOVES.filter(m => m.warm && !used.has(m.id));
  if (!o.noWarm) { const w = warmups.find(m => !avoid.includes(m.muscle)); if (w) put(w, true); }

  /** The first stop for a muscle is the move you know best, so you can see it grow. After that, something different. */
  const pick = (muscle: Muscle, first: boolean) => {
    let c = MOVES.filter(m => !m.warm && m.muscle === muscle && fits(m, place) && !used.has(m.id) && !hurts(m, avoid));
    const only = (what: Move["place"]) => { const x = c.filter(m => m.place === what); if (x.length) c = x; };
    if (place === "gym") { if (minutes < 15) only("both"); else if (muscle !== "core") only("gym"); } // no time to set up a machine
    const steps = new Set(c.map(m => m.harder)); // a harder version waits until the easier one has been passed
    const seen = (m: Move) => log.reduce((n, l, i) => (l.stops.some(s => s.move === m.id) ? i + 1 : n), 0);
    const known = c.filter(seen).sort((a, b) => seen(b) - seen(a)), fresh = c.filter(m => !seen(m) && !steps.has(m.id));
    return first ? known[0] ?? fresh[0] ?? c[0] : fresh[0] ?? known.at(-1) ?? c[0];
  };
  const order = MUSCLES.filter(m => m !== "core" && !avoid.includes(m)).sort((a, b) => f[b] - f[a]);
  let focus = order.filter(m => f[m] >= RESTED).slice(0, place === "home" && minutes > 30 ? 5 : 3); if (!focus.length) focus = order.slice(0, 1);
  const core = !avoid.includes("core") && (minutes >= 15 || !focus.length) ? pick("core", true) : undefined, room = minutes - (core ? cost({ move: core.id, target: core.from, sets: setsFor(core, minutes) }) : 0);
  const time = () => minutesFor(stops), mains = () => stops.filter(s => !s.warm).length;
  for (let round = 0; focus.length && mains() < most && round < 4; round++) for (const muscle of focus) {
    const m = pick(muscle, round === 0); if (!m || mains() >= most) continue;
    const s = { ...target(m, log, false), sets: setsFor(m, minutes) }; if (mains() && time() + cost(s) > room) continue;
    put(m);
  }
  if (core && (!mains() || time() + cost({ move: core.id, target: core.from, sets: setsFor(core, minutes) }) <= minutes * 1.05)) put(core);
  // so much is sore that nothing fitted: whatever muscle is left, or else a gentle day of loosening up
  if (!mains()) { const m = [...order, ...(avoid.includes("core") ? [] : ["core" as const])].map(x => pick(x, true)).find(Boolean); if (m) put(m); }
  const day: Day = { place, minutes, avoid, resting, stops };
  if (!mains() && !o.noWarm) { const kind = warmups.filter(m => !avoid.includes(m.muscle)); stops.length = 0; (kind.length ? kind : warmups).forEach(m => put(m, true)); return { ...day, minutes: Math.min(minutes, 5), gentle: true }; }
  return o.noOneMore ? day : withOneMore(day, log, o.used);
}

/** Is there a next step inside the range: another rep, the next weight, or a harder version? */
const canGrow = (m: Move, last: number, free: (m: Move) => boolean) => last + (m.unit === "secs" ? 5 : 1) <= m.to || !!m.step || (!!m.harder && free(getMove(m.harder)!));
/** Exactly one stop a day goes one step past last time: the first one you've done before that can still grow. If they are all at the top, the one that went past it the least. On your first day it's the first real one. */
function withOneMore(day: Day, log: Log[], used: string[] = []): Day {
  if (day.stops.some(s => s.oneMore)) return day;
  const open = day.stops.map((s, i) => ({ s, i, m: getMove(s.move)! })).filter(x => !x.s.warm && !x.s.did.length); if (!open.length) return day;
  const free = (i: number) => { const f = freeOn(day, i); return (m: Move) => f(m) && !used.includes(m.id); }; // what you did earlier today doesn't come back
  const known = open.filter(x => x.s.last), grow = known.filter(x => canGrow(x.m, x.s.last!, free(x.i))), past = (x: typeof open[number]) => x.s.last! / x.m.to, reps = (l: typeof open) => l.find(x => x.m.unit === "reps") ?? l[0];
  const best = reps(grow) ?? known.sort((a, b) => past(a) - past(b))[0] ?? reps(open);
  return { ...day, stops: day.stops.map((s, i) => (i === best.i ? { ...s, last: undefined, ...target(best.m, log, true, free(i)), oneMore: true } : s)).map(tidy) };
}
/** Can this move stand at stop i? Not twice on one trail, and never with a sore muscle. */
const freeOn = (day: Day, i: number) => (m: Move) => !hurts(m, day.avoid) && !day.stops.some((s, k) => k !== i && s.move === m.id);
const tidy = (s: Stop): Stop => { const c = { ...s }; if (c.last === undefined) delete c.last; return c; };

/** Another move for the same muscle, going round the list so each tap gives something new. */
export function swapStop(day: Day, i: number, log: Log[], _today: string): Day {
  const now = day.stops[i], m = getMove(now.move)!, free = freeOn(day, i), good = (x: Move) => !!x.warm === !!m.warm && fits(x, day.place) && (x.id === m.id || free(x));
  const ring = MOVES.filter(x => x.muscle === m.muscle && good(x));
  let next = ring[(ring.findIndex(x => x.id === m.id) + 1) % ring.length] ?? m;
  if (next.id === m.id) next = MOVES.find(x => x.id !== m.id && good(x)) ?? m;
  // never the harder version of it, because Jugnu has already said this name out loud
  const stop = tidy({ ...(now.warm ? { move: next.id, target: next.from } : target(next, log, !!now.oneMore, () => false)), sets: now.warm ? 1 : setsFor(next, day.minutes), did: [], ...(now.warm ? { warm: true } : {}), ...(now.oneMore ? { oneMore: true } : {}) });
  return { ...day, stops: day.stops.map((s, k) => (k === i ? stop : s)) };
}

/** Plans the rest of the trail again and never touches what is already done. */
export function rebuild(day: Day, change: Partial<Pick<Day, "place" | "minutes" | "avoid">>, log: Log[], today: string): Day {
  const o = { ...day, ...change }, over = (s: Stop) => { const m = getMove(s.move)!; return (!s.warm && hurts(m, o.avoid)) || !fits(m, o.place); };
  const done = day.stops.filter(s => s.did.length).map(s => (over(s) ? { ...s, sets: s.did.length } : s)); // it hurts, or the machine isn't here: the exercise ends now
  if (!done.length) return makeDay({ place: o.place, minutes: o.minutes, avoid: o.avoid, log, today });
  const left = Math.max(5, o.minutes - minutesFor(done)), hasGold = done.some(s => s.oneMore);
  const next = makeDay({ place: o.place, minutes: left, avoid: o.avoid, log, today, used: done.map(s => s.move), noWarm: true, noOneMore: hasGold });
  return { ...next, minutes: Math.min(o.minutes, LONGEST[o.place]), stops: [...done, ...next.stops] };
}

/** The stop you're on: the first one with sets left. Equal to the number of stops when the trail is finished. */
export const currentStop = (day: Day) => { const i = day.stops.findIndex(s => s.did.length < s.sets); return i < 0 ? day.stops.length : i; };
/** Leave a stop early and keep the sets you did. */
export const moveOn = (day: Day, i: number): Day => (day.stops[i]?.did.length ? { ...day, stops: day.stops.map((s, k) => (k === i ? { ...s, sets: s.did.length } : s)) } : day);
