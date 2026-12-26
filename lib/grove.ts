import { getMove } from "./moves.ts";
import type { Log } from "./plan.ts";

/** One of your trees. side: left or right of the trail. off: 0 stands close to it, 1 far away. far: its place on the two hills at the horizon while it is too far away to see on its own, 0 to 1 on the first and 1 to 2 on the second. */
export type Tree = { kind: "pine" | "round"; look: number; tall: number; tone: "leaf" | "teal" | "olive"; side: 1 | -1; off: number; far: number };
export const LOOKS = 4;
/** Numbers between 0 and 1 that only depend on the day, so a tree looks the same for ever. */
const dice = (day: string) => { let h = 7; for (const x of day) h = (h * 31 + x.charCodeAt(0)) % 99991; return (n: number) => { const x = Math.sin(h * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); }; };

/** Every workout is a tree: a pine from the gym, a round one from home, and taller the more you did. n counts from the very first workout.
 *  Two workouts in a row stand on two sides of the trail, but which one goes left changes, so gym and home trees mix. */
export function treeOf(l: Log, n: number): Tree {
  const r = dice(l.day), sets = l.stops.reduce((a, s) => a + (getMove(s.move)?.warm ? 0 : s.did.length), 0), kind = l.place === "gym" ? "pine" : "round", t = r(3);
  return { kind, look: Math.floor(r(1) * LOOKS), tall: Math.min(1, sets / 18) * 0.85 + r(2) * 0.15, tone: t < 0.5 ? "leaf" : t < 0.78 && kind === "pine" ? "teal" : "olive", side: (n % 2 === 0) === (dice(`pair ${n >> 1}`)(5) < 0.5) ? 1 : -1, off: r(4), far: (n % 2) + r(6) };
}
/** The newest tree first, because it stands closest to you. */
export const treesOf = (log: Log[]): Tree[] => log.map(treeOf).reverse();

/** A workout seen from the inside: one ring for every set. True is the gold one, the last set of the "one more". */
export const ringsOf = (l: Log): boolean[] => l.stops.flatMap(s => s.did.map((_, i) => !!s.oneMore && i === s.did.length - 1));
export const setsText = (did: number[]) => (did.length > 1 && did.every(n => n === did[0]) ? `${did.length} × ${did[0]}` : did.join(", "));

/** Today's "one more", if it was reached, and how it compares with last time. */
export function goldOf(log: Log[]): { move: string; key: "one_more" | "one_more_than" | "step_up" } | null {
  const x = log.at(-1)?.stops.find(s => s.oneMore && s.did.some(n => n >= s.target)); if (!x) return null;
  const past = log.slice(0, -1).flatMap(l => l.stops).filter(s => s.did.length), same = past.filter(s => s.move === x.move).at(-1);
  if (same) return { move: x.move, key: (x.kg ?? 0) > (same.kg ?? 0) ? "step_up" : "one_more_than" };
  return { move: x.move, key: past.some(s => getMove(s.move)?.harder === x.move) ? "step_up" : "one_more" };
}

/** A ring as an SVG path, a little uneven, like the rings inside a real tree. */
export function ringPath(i: number, r: number): string {
  const n = 28, at = (k: number) => { const a = (k / n) * Math.PI * 2, d = r * (1 + 0.035 * Math.sin(3 * a + 0.7 * i) + 0.02 * Math.sin(5 * a + i)); return [Math.cos(a) * d, Math.sin(a) * d]; }, f = (x: number) => x.toFixed(2);
  let p = ""; for (let k = 0; k < n; k++) { const [x, y] = at(k), [X, Y] = at((k + 1) % n), mx = f((x + X) / 2), my = f((y + Y) / 2); p += k ? `Q${f(x)} ${f(y)} ${mx} ${my}` : `M${mx} ${my}`; }
  const [x, y] = at(0), [X, Y] = at(1); return `${p}Q${f(x)} ${f(y)} ${f((x + X) / 2)} ${f((y + Y) / 2)}Z`;
}

/** Walking through your forest: pull, scroll, tap a tree or use the arrow keys. "at" is the tree in front of you, and 0 is the newest one. */
export class Stroll {
  at = 0; per: number; private n: number; private goal = 0; private speed = 0; private way = 0; private held = false; private ease = 160;
  /** n trees, and how many of them go by for one pixel of pulling. */
  constructor(n: number, per: number) { this.n = n; this.per = per; }
  /** From the newest tree there is only one way to go, so the first pull always goes into the forest, up or down. */
  pull(dy: number, ms: number) {
    if (!this.held) { this.held = true; this.speed = 0; if (this.at < 0.5) this.way = 0; }
    if (!dy) return; this.way ||= Math.sign(dy); const end = this.n - 1; let d = dy * this.way * this.per;
    if ((this.at <= 0 && d < 0) || (this.at >= end && d > 0)) d *= 0.2; // the edge of the forest gives way a little
    const was = this.at; this.at = Math.max(-0.3, Math.min(end + 0.3, was + d)); this.speed = 0.6 * this.speed + (0.4 * (this.at - was)) / Math.max(4, ms);
  }
  letGo() { this.held = false; this.to(this.at + this.speed * 320, 320); }
  to(j: number, ease = 160) { this.held = false; this.goal = Math.max(0, Math.min(this.n - 1, Math.round(j))); this.ease = ease; }
  by(k: number) { this.to((this.held ? this.at : this.goal) + k); }
  /** One moment further. False once you stand still in front of a tree. */
  step(ms: number): boolean {
    if (this.held) return true; const d = this.goal - this.at; if (Math.abs(d) < 0.004) { this.at = this.goal; return false; }
    this.at += d * (1 - Math.exp(-ms / this.ease)); return true;
  }
}
