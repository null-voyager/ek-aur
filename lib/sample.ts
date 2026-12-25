import { addDays, weekday } from "./dates";
import type { Log } from "./plan";
import { fresh, type State } from "./state";

/** A made-up person on day 24, so anyone can see the whole app straight away. */
export function samplePerson(lang: string, today: string, words: { rain: string; veg: string }, recording?: string): State {
  const w = weekday(today), days = [0, 6, 4, 3].map(d => (w + d) % 7).sort(), dates: string[] = [];
  for (let d = addDays(today, -1); dates.length < 23; d = addDays(d, -1)) if (days.includes(weekday(d))) dates.unshift(d);
  const log: Log[] = dates.map((day, i) => {
    const legs = (22 - i) % 2 === 0, home = i % 7 === 3, up = Math.floor(i / 6);
    const stops: [string, number, number?][] = home ? [["squat", 10 + up], ["knee_pushup", 6 + up], ["back_lift", 8 + up], ["plank", 25]]
      : legs ? [["leg_press", 8 + (i % 4), 50 + 5 * up], ["leg_curl", 10, 20], ["goblet_squat", 10, 10], ["plank", 30]]
      : [["lat_pulldown", i >= 21 ? 10 : 8 + (i % 3), 27.5 + 2.5 * up], ["bench_press", 10, 22.5 + 2.5 * up], ["shoulder_press", 8, 7.5], ["biceps_curl", 10, 7], ["plank", 30]];
    return { day, place: home ? "home" : "gym", minutes: home ? 15 : 45, stops: stops.map(([move, n, kg]) => ({ move, target: n, did: move === "plank" ? [n, n] : [n, n, n], ...(kg ? { kg } : {}) })) };
  });
  const missed = dates.find(d => d >= addDays(today, -17)) ?? dates[0];
  return { ...fresh(), lang, place: "gym", days, began: dates[0], streak: 23, best: 23, log, facts: [{ text: words.veg, en: "vegetarian" }],
    cases: [{ days: [addDays(missed, -1)], on: missed, result: "paid", text: words.rain, ...(recording ? { audio: recording } : {}) }] };
}
