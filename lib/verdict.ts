export type Verdict = "rest" | "freeze" | "sentence";
/** rest: P(needs rest) 0-1. valid: excuse quality 0-3. Health always wins, and the bar for it is low on purpose. */
export const decide = (rest: number, valid: number): Verdict =>
  rest >= 0.4 ? "rest" : valid >= 1.8 ? "freeze" : "sentence";
