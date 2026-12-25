export type Pt = { x: number; y: number; visibility?: number };
export type MoveId = "squat" | "jack" | "wallpush" | "lunge";

export function angle(a: Pt, b: Pt, c: Pt) {
  const d = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)) * 180 / Math.PI;
  return d > 180 ? 360 - d : d;
}
const seen = (...p: Pt[]) => p.every(q => q && (q.visibility ?? 1) > 0.5);

/** How far into the movement the body is: "in" (bottom of a rep), "out" (start), or null when unclear. */
export function phase(move: MoveId, l: Pt[], aspect = 1): "in" | "out" | null {
  const p = l.map(q => ({ ...q, x: q.x * aspect })); // landmarks are normalised, so undo the frame's aspect ratio
  if (move === "jack") {
    if (!seen(p[11], p[12], p[15], p[16])) return null;
    const up = p[15].y < p[11].y && p[16].y < p[12].y;
    const down = p[15].y > (p[11].y + p[23].y) / 2 && p[16].y > (p[12].y + p[24].y) / 2;
    return up ? "in" : down ? "out" : null;
  }
  const sides = move === "wallpush" ? [[11, 13, 15], [12, 14, 16]] : [[23, 25, 27], [24, 26, 28]];
  const a = sides.filter(s => seen(p[s[0]], p[s[1]], p[s[2]])).map(s => angle(p[s[0]], p[s[1]], p[s[2]]));
  if (!a.length) return null;
  const v = move === "lunge" ? Math.min(...a) : a.reduce((x, y) => x + y) / a.length;
  return v < 115 ? "in" : v > 152 ? "out" : null;
}

/** Counts a rep on out -> in -> out. Each phase must hold for 2 frames, so one noisy frame can't count. */
export function repCounter() {
  let state: "out" | "in" | null = null, cand: string | null = null, n = 0, reps = 0;
  return (ph: "in" | "out" | null) => {
    if (!ph) return reps;
    n = ph === cand ? n + 1 : 1; cand = ph;
    if (n >= 2 && ph !== state) {
      if (state === "in" && ph === "out") reps++;
      if (state !== null || ph === "out") state = ph;
    }
    return reps;
  };
}
