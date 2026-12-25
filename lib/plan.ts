import { dayDiff } from "./dates.ts";
import { MOVES, MUSCLES, getMove, type Move, type Muscle, type Place } from "./moves.ts";

export type Goal = { move: string; kg?: number; target: number; last?: number; up?: boolean };
export type Stop = Goal & { sets: number; did: number[]; warm?: boolean; oneMore?: boolean };
export type Day = { place: Place; minutes: number; avoid: Muscle[]; resting: Muscle[]; stops: Stop[]; gentle?: boolean };
export type Log = { day: string; place: Place; minutes: number; stops: { move: string; kg?: number; target: number; did: number[]; oneMore?: boolean }[] };

export const USUAL: Record<Place, number> = { gym: 45, home: 15 };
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

/** What to aim for. "One more" is one rep, or five seconds, or the next weight, or the next harder version. */
export function target(m: Move, log: Log[], oneMore: boolean): Goal {
  const l = lastTime(log, m.id), kg = l?.kg ?? m.kg, base = kg === undefined ? { move: m.id } : { move: m.id, kg }, bit = m.unit === "secs" ? 5 : 1;
  if (!l) return { ...base, target: m.from + (oneMore ? bit : 0) };
  const last = Math.max(1, Math.round(l.did.reduce((a, b) => a + b, 0) / l.did.length));
  if (!oneMore) return { ...base, target: Math.min(last, m.to), last };
  if (last + bit <= m.to) return { ...base, target: last + bit, last };
  if (m.step && kg !== undefined) return { move: m.id, kg: kg + m.step, target: m.from, up: true };
  const next = m.harder && getMove(m.harder);
  return next ? { ...target(next, log, false), up: true } : { ...base, target: last + bit, last };
}

const cost = (s: { move: string; target: number; sets: number; warm?: boolean }) => {
  const m = getMove(s.move)!; if (s.warm) return 1.25;
  const work = (m.unit === "secs" ? s.target : s.target * 3) / 60;
  return m.place === "gym" ? s.sets * (work + 2) + 2.5 : s.sets * (work + 0.6) + 0.3;
};
export const minutesFor = (stops: Stop[]) => stops.reduce((n, s) => n + cost(s), 0);

const fits = (m: Move, place: Place) => m.place === place || m.place === "both";
const setsFor = (m: Move, minutes: number) => (minutes <= 7 ? 1 : minutes <= 12 || (m.place === "gym" && minutes < 30) ? Math.min(2, m.sets) : m.sets);

export function makeDay(o: { place: Place; minutes: number; avoid?: Muscle[]; log: Log[]; today: string; used?: string[]; noWarm?: boolean; noOneMore?: boolean }): Day {
  const { place, minutes, log, today } = o, avoid = [...new Set(o.avoid ?? [])], f = freshness(log, today);
  const tired = MUSCLES.filter(m => f[m] < RESTED), resting = MUSCLES.filter(m => avoid.includes(m) || tired.includes(m));
  const used = new Set(o.used ?? []), stops: Stop[] = [];
  const put = (m: Move, warm = false) => { used.add(m.id); stops.push({ ...(warm ? { move: m.id, target: m.from } : target(m, log, false)), sets: warm ? 1 : setsFor(m, minutes), did: [], ...(warm ? { warm } : {}) }); };
  const warmups = MOVES.filter(m => m.warm && !used.has(m.id));

  if (avoid.length === MUSCLES.length) { warmups.forEach(m => put(m, true)); return { place, minutes: Math.min(minutes, 5), avoid, resting, stops, gentle: true }; }
  if (!o.noWarm) { const w = warmups.find(m => !avoid.includes(m.muscle)); if (w) put(w, true); }

  const allowed = (muscle: Muscle) => MOVES.filter(m => !m.warm && m.muscle === muscle && fits(m, place) && !used.has(m.id) && !(m.also ?? []).some(a => avoid.includes(a)));
  /** The first stop for a muscle is the move you know best, so you can see it grow. After that, something different. */
  const pick = (muscle: Muscle, first: boolean) => {
    let c = allowed(muscle);
    if (place === "gym" && minutes >= 15 && muscle !== "core") { const real = c.filter(m => m.place === "gym"); if (real.length) c = real; }
    if (place === "gym" && minutes < 15) c = c.filter(m => m.place === "both");
    const steps = new Set(c.map(m => m.harder)); // a harder version waits until the easier one has been passed
    const seen = (m: Move) => log.reduce((n, l, i) => (l.stops.some(s => s.move === m.id) ? i + 1 : n), 0);
    const known = c.filter(seen).sort((a, b) => seen(b) - seen(a)), fresh = c.filter(m => !seen(m) && !steps.has(m.id));
    return first ? known[0] ?? fresh[0] ?? c[0] : fresh[0] ?? known.at(-1) ?? c[0];
  };
  const order = MUSCLES.filter(m => m !== "core" && !avoid.includes(m)).sort((a, b) => f[b] - f[a]);
  let focus = order.filter(m => f[m] >= RESTED).slice(0, 3); if (!focus.length) focus = order.slice(0, 1);
  const core = !avoid.includes("core") && (minutes >= 15 || !focus.length) ? pick("core", true) : undefined, room = minutes - (core ? cost({ move: core.id, target: core.from, sets: setsFor(core, minutes) }) : 0);
  const time = () => minutesFor(stops), mains = () => stops.filter(s => !s.warm).length;
  for (let round = 0; focus.length && mains() < 7 && round < 4; round++) for (const muscle of focus) {
    const m = pick(muscle, round === 0); if (!m || mains() >= 7) continue;
    const s = { ...target(m, log, false), sets: setsFor(m, minutes) }; if (mains() && time() + cost(s) > room) continue;
    put(m);
  }
  if (core && (!mains() || time() + cost({ move: core.id, target: core.from, sets: setsFor(core, minutes) }) <= minutes * 1.05)) put(core);
  const day: Day = { place, minutes, avoid, resting, stops };
  return o.noOneMore ? day : withOneMore(day, log);
}

/** Exactly one stop a day goes one step past last time: the first one you've done before, or else the first real one. */
function withOneMore(day: Day, log: Log[]): Day {
  if (day.stops.some(s => s.oneMore)) return day;
  const open = day.stops.map((s, i) => ({ s, i, m: getMove(s.move)! })).filter(x => !x.s.warm && !x.s.did.length); if (!open.length) return day;
  const best = open.find(x => x.m.unit === "reps" && x.s.last) ?? open.find(x => x.m.unit === "reps") ?? open[0];
  return { ...day, stops: day.stops.map((s, i) => (i === best.i ? { ...s, last: undefined, ...target(best.m, log, true), oneMore: true } : s)).map(tidy) };
}
const tidy = (s: Stop): Stop => { const c = { ...s }; if (c.last === undefined) delete c.last; return c; };

/** Another move for the same muscle, going round the list so each tap gives something new. */
export function swapStop(day: Day, i: number, log: Log[], _today: string): Day {
  const now = day.stops[i], m = getMove(now.move)!, others = new Set(day.stops.filter((_, k) => k !== i).map(s => s.move));
  const ring = MOVES.filter(x => !!x.warm === !!m.warm && x.muscle === m.muscle && fits(x, day.place) && !others.has(x.id));
  let next = ring[(ring.findIndex(x => x.id === m.id) + 1) % Math.max(1, ring.length)];
  if (!next || next.id === m.id) next = MOVES.find(x => !!x.warm === !!m.warm && fits(x, day.place) && !others.has(x.id) && x.id !== m.id && !day.avoid.includes(x.muscle)) ?? m;
  const stop = tidy({ ...(now.warm ? { move: next.id, target: next.from } : target(next, log, !!now.oneMore)), sets: now.warm ? 1 : setsFor(next, day.minutes), did: [], ...(now.warm ? { warm: true } : {}), ...(now.oneMore ? { oneMore: true } : {}) });
  return { ...day, stops: day.stops.map((s, k) => (k === i ? stop : s)) };
}

/** Plans the rest of the trail again and never touches what is already done. */
export function rebuild(day: Day, change: Partial<Pick<Day, "place" | "minutes" | "avoid">>, log: Log[], today: string): Day {
  const o = { ...day, ...change }, done = day.stops.filter(s => s.did.length);
  if (!done.length) return makeDay({ place: o.place, minutes: o.minutes, avoid: o.avoid, log, today });
  const left = Math.max(5, o.minutes - minutesFor(done)), hasGold = done.some(s => s.oneMore);
  const next = makeDay({ place: o.place, minutes: left, avoid: o.avoid, log, today, used: done.map(s => s.move), noWarm: true, noOneMore: hasGold });
  return { ...next, minutes: o.minutes, stops: [...done, ...next.stops] };
}

/** The stop you're on: the first one with sets left. Equal to the number of stops when the trail is finished. */
export const currentStop = (day: Day) => { const i = day.stops.findIndex(s => s.did.length < s.sets); return i < 0 ? day.stops.length : i; };
/** Leave a stop early and keep the sets you did. */
export const moveOn = (day: Day, i: number): Day => (day.stops[i]?.did.length ? { ...day, stops: day.stops.map((s, k) => (k === i ? { ...s, sets: s.did.length } : s)) } : day);
