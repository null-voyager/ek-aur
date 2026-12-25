export type Verdict = "rest" | "freeze" | "sentence";
/** rest: P(needs rest) 0-1. valid: excuse quality 0-3. Health always wins, and the bar for it is low on purpose. */
export const decide = (rest: number, valid: number): Verdict =>
  rest >= 0.4 ? "rest" : valid >= 1.8 ? "freeze" : "sentence";

/** Prism picks "new" or "e0", "e1"… for the earlier excuse this one repeats. Returns its index, or null. */
export function matched(a: { choice: string; confidence: number } | undefined, count: number): number | null {
  const i = a && a.confidence > 0.5 && /^e\d+$/.test(a.choice) ? Number(a.choice.slice(1)) : -1;
  return i >= 0 && i < count ? i : null;
}
