/** Draws the woods. One picture stays behind every screen, and the view moves through it. No React in here. */
import type { Tree } from "./grove.ts";
import { stand } from "./trees.ts";

type View = {
  p: number;      // where you are on the trail, counted in stops
  lift: number;   // moves the picture up, as a share of the screen height
  sky: number;    // the height of the moon, as a share of the screen height. Below 0 it is out of sight
  zoom: number;   // 1 is normal, more is closer to the stop in front of you
  mid: number;    // 0 to 1, slides the stop in front of you to the middle
  pan: number;    // leans the camera to one side, as a share of the width of the trail
  dim: number;    // 0 to 1, a calm clearing instead of the woods, behind busy screens
  flood: number;  // 0 dry, 1 a river over the trail
  planks: number; // planks laid on the bridge, 0 to 20
  camp: number;   // 0 to 1, a tent beside the trail on rest days
  wood: number;   // 0 to 1, your own trees instead of the woods around the trail
  pick: number;   // which of your trees is lit. 0 is the newest
  grow: number;   // 0 to 1, how far the newest tree has grown
};
type Tween = { k: keyof View; from: number; to: number; t0: number; ms: number; f: (x: number) => number; done: () => void };
export const PLANKS = 20;
const RIVER = [0.42, 1.62] as const; // the river lies between these two points of the trail
const SHRINK = 0.8, STEP = 0.1185;   // each stop further away is smaller, and closer to the next
const FRONT = 0.1;                   // how far in front of you the tree is that you look at
const HALF = { pine: 0.22, round: 0.34 }; // half the width of a tree, as a share of its height
const HILLS = 4.7;                   // from here on your trees stand on the hills at the horizon
const CAMP = 0.29;                   // how far beside the trail the tent stands
const FLAT = 0.52;                   // you look down on the ground at an angle, so a path running sideways looks about half as wide

export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const spring = (x: number) => 1 - Math.pow(1 - x, 3) * Math.cos(x * Math.PI * 1.5);
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b), k = Math.max(0, Math.min(1, t)); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`; };
const ramp = (stops: [number, string][], v: number) => {
  if (v <= stops[0][0]) return mix(stops[0][1], stops[0][1], 0);
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return mix(stops.at(-1)![1], stops.at(-1)![1], 0);
};
const GROUND: [number, string][] = [[-1.2, "#50655a"], [0, "#475b4f"], [1.6, "#3f524c"], [3.2, "#3a4a4b"], [5.4, "#353f45"]];
const PATH: [number, string][] = [[-1, "#d3c6aa"], [1, "#c9bd9f"], [3.4, "#a5a58d"], [5.4, "#737d74"]], EARTH: [number, string][] = [[-1, "#b5a886"], [1, "#aca082"], [3.4, "#8e917c"], [5.4, "#6a746d"]];

export class Scene {
  v: View = { p: 0, lift: 0, sky: 0.2, zoom: 1, mid: 0, pan: 0, dim: 0, flood: 0, planks: 0, camp: 0, wood: 0, pick: 0, grow: 1 };
  W = 1; H = 1; U = 1; cx = 0; low = false; front = 0.742; private half = 0; private step = STEP;
  private watchers = new Set<() => void>();
  mine: Tree[] = []; // your forest, the newest tree first
  moon = 1;    // which side of the sky it is on
  start = 0;   // where today's first stop is. After a river it lies on the far bank
  private home = 0; // where on the trail your forest begins
  private c: CanvasRenderingContext2D; private tw: Tween[] = []; private raf = 0; private dpr = 1;
  calm = false; // this phone asks for less motion
  private drawn = 0; private last = 0; private stale = true; private slow = 0; private sharp = 2;
  private el: HTMLCanvasElement; constructor(el: HTMLCanvasElement) {
    this.el = el; this.c = el.getContext("2d")!; this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.size(); this.raf = requestAnimationFrame(this.tick);
  }
  end() { cancelAnimationFrame(this.raf); }
  /** Runs after every picture, so buttons can stay on the trail. Call the returned function to stop. */
  watch(f: () => void) { this.watchers.add(f); return () => { this.watchers.delete(f); }; }
  size = () => {
    const r = this.el.getBoundingClientRect(); this.dpr = Math.min(this.sharp, devicePixelRatio || 1); this.stale = true;
    this.W = r.width; this.H = r.height;
    // a phone on its side: the words take one half, and the picture stands in the middle of the other and gets the whole height
    this.low = this.H <= 480 && this.W >= 560; this.U = this.low ? Math.min(330, this.H * 0.92) : Math.min(this.W, Math.max(330, this.H * 0.56), 480); this.cx = this.W * (this.low ? 0.5 + 0.235 * this.moon : 0.5); this.half = Math.min(this.cx, this.W - this.cx); this.front = this.low ? 0.8 : 0.742; this.step = this.low ? 0.178 : STEP;
    this.el.width = Math.round(this.W * this.dpr); this.el.height = Math.round(this.H * this.dpr);
  };
  set(v: Partial<View>) { this.tw = this.tw.filter(t => { const hit = t.k in v; if (hit) t.done(); return !hit; }); Object.assign(this.v, v); this.stale = true; }
  to(v: Partial<View>, ms = 900, how: "inOut" | "out" | "spring" = "inOut"): Promise<void> {
    const f = how === "out" ? easeOut : how === "spring" ? spring : easeInOut, t0 = performance.now(), keys = Object.keys(v) as (keyof View)[];
    this.tw = this.tw.filter(t => { const hit = keys.includes(t.k); if (hit) t.done(); return !hit; });
    return Promise.all(keys.map(k => new Promise<void>(done => this.tw.push({ k, from: this.v[k], to: v[k]!, t0, ms: this.calm ? 1 : ms, f, done })))).then(() => {});
  }

  /** The trail seen from above the path: y goes up and shrinks with distance, x swings from side to side. */
  private s = (dz: number) => Math.pow(SHRINK, dz);
  private Y = (dz: number) => {
    const y0 = this.H * this.front, far = y0 - (this.step / (1 - SHRINK)) * this.H;
    return dz < 0 ? y0 + this.H * (0.1322 * -dz + 0.062 * dz * dz) : far + (y0 - far) * this.s(dz);
  };
  private X = (z: number, dz: number) => this.cx - ((Math.cos(Math.PI * z) - 0.05 * Math.cos(3 * Math.PI * z)) / 0.95) * this.U * 0.158 * (dz < 0 ? 1 / (1 + 0.75 * dz * dz) : Math.pow(0.93, dz));
  private wide = (dz: number) => 46 * (this.U / 390) * Math.pow(0.74, dz);
  /** The middle of the trail, and one step to the side of it, measured on the ground at right angles to the way it runs. */
  private way(z: number, dz: number) { const tx = this.X(z + 0.02, dz + 0.02) - this.X(z - 0.02, dz - 0.02), ty = (this.Y(dz + 0.02) - this.Y(dz - 0.02)) / FLAT, d = Math.hypot(tx, ty) || 1; return { x: this.X(z, dz), y: this.Y(dz), nx: -ty / d, ny: (tx / d) * FLAT }; }
  private side = (x: number) => (this.cx - x) * this.v.mid + this.v.pan * this.U;
  private eye() { return { x: this.X(this.v.p, 0), y: this.Y(0) }; }
  /** Where a point of the trail is on the screen right now. */
  place(z: number) {
    const dz = z - this.v.p, e = this.eye(), k = this.v.zoom, x = this.X(z, dz), y = this.Y(dz);
    return { x: e.x + (x - e.x) * k + this.side(e.x), y: e.y + (y - e.y) * k + this.v.lift * this.H, s: this.s(dz) * k * (this.U / 390), dz, side: Math.round(z) % 2 ? 1 : -1, fade: Math.max(0, Math.min(1, (5.6 - dz) * 2)) * Math.max(0, Math.min(1, (dz + 1) * 3)) };
  }
  /** The lift that brings the far end of the trail just below this height, so words above it stay easy to read. */
  under(y: number) { return this.low ? 0 : Math.max(-0.2, Math.min(0.12, (y + 16) / this.H - 0.327)); }
  /** The lift that keeps the stop in front of you above this height, with a gap between them. */
  above(y: number, gap = 26) { return this.low ? 0 : Math.max(-0.12, Math.min(0, (y - (46 + gap) * (this.U / 390)) / this.H - this.front)); }
  /** The zoom that keeps the last stop in sight below the words above the trail. It is 1 when there is room, and n is how many stops are still ahead. */
  clear(words: number, n: number, lift = 0) { if (this.low || n < 1) return 1; const dz = Math.min(5, n), eye = this.Y(0); return Math.max(0.74, Math.min(1, (eye + lift * this.H - words - 8) / (eye - this.Y(dz) + 46 * this.s(dz) * (this.U / 390)))); }
  /** The moon grows with the screen, up to its size on the largest phone. */
  get moonSize() { return Math.min(29, 27 * this.U / 390); }
  /** At the very top, and still whole. */
  moonHigh() { return (this.moonSize + 3) / this.H; }
  /** A height for the moon under whatever ends at top, and over the far hills. Where there is no room for it, it stays out of sight. */
  moonUnder(top: number, lift = 0) { if (this.low) return 0.1; const k = this.U / 390, r = this.moonSize, high = top + r + 8, y = Math.min(Math.max(0.2 * this.H, high), this.Y(5.45) + lift * this.H - 26 * k - r); return y < high - 4 ? -0.15 : y / this.H; }
  /** Where today's nth stop is on the screen. */
  stop(i: number) { return this.place(this.start + i); }
  /** The bridge is one straight line between the two ends of the trail, before the camera is applied. */
  private span(n: number) {
    const a = RIVER[0] - 0.05, b = RIVER[1] + 0.05, z = a + ((n + 0.5) / PLANKS) * (b - a), A = a - this.v.p, B = b - this.v.p, dz = z - this.v.p, y = this.Y(dz), f = (y - this.Y(A)) / (this.Y(B) - this.Y(A));
    return { x: this.X(a, A) + (this.X(b, B) - this.X(a, A)) * f, y, dz, s: this.s(dz) * (this.U / 390), tilt: Math.atan2(this.X(b, B) - this.X(a, A), this.Y(A) - this.Y(B)) };
  }
  /** Where the nth plank is on the screen. */
  plank(n: number) { const q = this.span(n), e = this.eye(), k = this.v.zoom; return { x: e.x + (q.x - e.x) * k + this.side(e.x), y: e.y + (q.y - e.y) * k + this.v.lift * this.H, s: q.s * k }; }

  /** Your forest begins where you stand now, so turning round never moves the ground under you. */
  turn() { if (this.v.wood < 0.02) this.home = this.v.p; }
  private get gap() { return Math.max(0.12, Math.min(0.36, 4.6 / Math.max(1, this.mine.length))); }
  /** Where a tree stands before the camera is applied: always beside the trail, so it never hides the way. */
  private spot(m: Tree, dz: number) {
    const k = this.U / 390, s = this.s(dz) * k, clear = this.U * 0.158 * Math.pow(0.93, Math.max(0, dz)) + this.wide(dz) * 0.5 + (m.kind === "pine" ? 34 : 50) * s, room = Math.max(10, Math.min(this.U * 1.1, this.half + 14 * k - clear));
    return { dz, s, x: this.cx + m.side * (clear + room * Math.pow(m.off, 1.5)), y: this.Y(dz) + (m.off - 0.4) * 9 * s };
  }
  private away = (j: number) => this.home + FRONT + j * this.gap - this.v.p;
  private height = (m: Tree, j: number) => (150 + 92 * m.tall) * (1 + 0.14 * Math.max(0, 1 - Math.abs(j - this.v.pick))) * (j ? 1 : this.v.grow);
  /** The view that brings your jth tree in front of you. Between two trees it is halfway between the two views. */
  facing(j: number) {
    const lean = (i: number) => { const m = this.mine[Math.max(0, Math.min(this.mine.length - 1, i))]; if (!m) return 0; const q = this.spot(m, FRONT), x = q.x - this.cx, edge = Math.max(0, this.half - (150 + 92 * m.tall) * 1.14 * q.s * HALF[m.kind] - 12); return (Math.sign(x) * Math.min(Math.abs(x), edge) - x) / this.U; }, i = Math.floor(j);
    return { p: this.home + j * this.gap, pick: j, pan: lean(i) + (lean(i + 1) - lean(i)) * (j - i) };
  }
  /** Where your jth tree is on the screen, and how tall it is there. */
  tree(j: number) {
    const m = this.mine[j]; if (!m) return null; const q = this.spot(m, this.away(j)), e = this.eye(), k = this.v.zoom;
    return { x: e.x + (q.x - e.x) * k + this.side(e.x), y: e.y + (q.y - e.y) * k + this.v.lift * this.H, h: this.height(m, j) * q.s * k, half: HALF[m.kind], side: m.side, dz: q.dz };
  }
  /** A good place beside the camp fire. */
  fire() { const e = this.eye(), z = this.v.zoom, k = this.U / 390, x = this.cx + this.U * CAMP - 134 * k, y = this.Y(0.02) - 46 * k; return { x: e.x + (x - e.x) * z + this.side(e.x), y: e.y + (y - e.y) * z + this.v.lift * this.H }; }
  /** How many of your trees go by for one pixel of pulling. */
  get stride() { return 0.62 / (this.step * this.H) / this.gap; }
  /** The tree under a finger, the closest one first. */
  treeAt(x: number, y: number): number | null {
    for (let j = 0; j < this.mine.length; j++) { const q = this.tree(j)!; if (q.dz < 0) continue; if (q.dz > 5) break; if (Math.abs(x - q.x) < Math.max(18, q.h * q.half) && y < q.y + 12 && y > q.y - Math.max(44, q.h)) return j; }
    return null;
  }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick); if (document.hidden) return;
    const busy = this.tw.length > 0 || this.stale, gone = t - this.last; this.last = t;
    // a moving camera gets every picture, leaves and stars need 25 a second, and in a clearing nothing moves at all
    if (!busy && (this.calm || this.v.dim >= 1 || t - this.drawn < 38)) return;
    this.tw = this.tw.filter(w => { const x = Math.min(1, (t - w.t0) / w.ms); if (x > 0) this.v[w.k] = w.from + (w.to - w.from) * w.f(x); if (x >= 1) { this.v[w.k] = w.to; w.done(); } return x < 1; });
    // a phone that can't keep up for half a second gets a softer picture instead of a jerky one. 30 a second is fine: that is what a phone saving power shows
    if (busy && gone < 400) { this.slow = Math.max(0, this.slow + (gone > 37 ? gone / 33 : -0.5)); if (this.slow > 15 && this.sharp > 1) { this.sharp = this.sharp > 1.5 ? 1.5 : 1; this.slow = 0; this.size(); } }
    this.drawn = t; this.stale = false; this.draw(this.calm ? 0 : t / 1000); this.watchers.forEach(f => f());
  };

  private draw(t: number) {
    const { c, W, H, U, cx, v } = this, k = U / 390, up = v.lift * H, flip = this.moon < 0; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (v.dim >= 1) return this.clearing(1);
    // every layer is only painted as far down as it can be seen, because the next one covers the rest
    const e = this.eye(), z = v.zoom, far = this.Y(5.45), low = (dz: number) => this.Y(dz) + 28 * this.s(dz) * k;
    const sky = c.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, "#262e33"); sky.addColorStop(0.55, "#2d353b"); sky.addColorStop(1, "#38454a"); c.fillStyle = sky; c.fillRect(0, 0, W, Math.min(H, Math.ceil(e.y + (far - e.y) * z + up)));
    // stars
    c.fillStyle = "#d3c6aa"; for (let i = 0; i < 46; i++) { const x = rnd(i) * W, y = rnd(i + 90) * H * 0.3 + up * 0.25; c.globalAlpha = 0.1 + 0.24 * rnd(i + 7) * (0.6 + 0.4 * Math.sin(t * 0.8 + i)); c.beginPath(); c.arc(x, y, 0.7 + rnd(i + 3) * 0.7, 0, 7); c.fill(); } c.globalAlpha = 1;
    // moon
    const mx = cx + U * (this.low ? 0.46 : 0.315) * this.moon, my = H * v.sky, mr = this.moonSize, halo = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5); halo.addColorStop(0, "rgba(230,220,195,.17)"); halo.addColorStop(1, "rgba(230,220,195,0)"); c.fillStyle = halo; c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    c.fillStyle = "#ddd2b6"; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.fillStyle = "rgba(120,120,100,.16)"; for (const [a, b, r] of [[-0.3, -0.25, 0.2], [0.32, 0.12, 0.27], [-0.12, 0.42, 0.15]]) { c.beginPath(); c.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); c.fill(); }

    // the camera: zoom towards the stop in front of you
    const side = this.side(e.x), dpr = this.dpr * z; c.setTransform(dpr, 0, 0, dpr, this.dpr * (e.x - e.x * z + side), this.dpr * (e.y - e.y * z + up));
    const L = Math.min(-20, e.x - (e.x + side) / z - 20), R = Math.max(W + 20, e.x + (W - e.x - side) / z + 20);
    // two far ridges with small trees. Your own trees stand there too while they are too far away to see one by one, so a big forest looks big, and in front of your first tree the hills are nearly bare
    const beyond = v.wood > 0 ? Math.max(0, Math.floor((HILLS + v.p - this.home - FRONT) / this.gap)) : this.mine.length, most = Math.min(this.mine.length, beyond + 160);
    const ridge = (row: 0 | 1, y: number, a: number, f: number, ph: number, col: string, n: number, foot: number) => {
      const top = (x: number) => y + Math.sin((x - cx) / (118 * f) + ph) * a + Math.sin((x - cx) / (47 * f) + ph * 2.1) * a * 0.35;
      for (let i = 0; i < n; i++) { const x = cx + ((i + rnd(i + ph * 9)) / n - 0.5) * (W + 160), away = Math.abs(x - cx) / U; if (away > 0.16) stand(c, dpr, "pine", i % 4, "ridge", x, top(x) + 6 * k, (26 + 30 * rnd(i + ph)) * k); }
      for (let j = beyond; j < most; j++) { const m = this.mine[j]; if (Math.floor(m.far) !== row) continue; const x = cx + ((m.far % 1) - 0.5) * (W + 160); if (Math.abs(x - cx) / U > 0.1) stand(c, dpr, m.kind, m.look, "ridge", x, top(x) + 6 * k, (18 + 20 * m.off + 18 * m.tall) * k, 0, Math.max(0, Math.min(1, (this.away(j) - HILLS) * 1.4)) * v.wood * (row ? 1 : 0.7)); }
      c.fillStyle = col; c.beginPath(); c.moveTo(L, foot); for (let x = L; x <= R + 14; x += 14) c.lineTo(x, top(x)); c.lineTo(R + 14, foot); c.fill();
    };
    ridge(0, far - (26 + 7 * Math.sin(v.p * 0.2)) * k, 13 * k, 1.5, 0.6 + v.p * 0.03, "#313b40", Math.ceil(W / 34), far + 14 * k); ridge(1, far - 2 * k, 10 * k, 1, 2.1 + v.p * 0.05, "#343f44", Math.ceil(W / 30), low(4.05));

    // the ground, in soft folds that come towards you as you walk
    const fold = 0.92, last = Math.floor((v.p - 2.9) / fold); for (let i = Math.ceil((v.p + 5.6) / fold); i >= last; i--) {
      const dz = i * fold - v.p, s = this.s(dz), y = this.Y(dz), a = Math.min(1, (5.6 - dz) * 1.6), foot = i > last ? low(dz - fold) : H * 1.4; if (a <= 0) continue;
      c.globalAlpha = a; const g = c.createLinearGradient(0, y - 24 * s * k, 0, y + 150 * s * k); g.addColorStop(0, ramp(GROUND, dz - 0.7)); g.addColorStop(1, ramp(GROUND, dz + 0.5)); c.fillStyle = g;
      c.beginPath(); c.moveTo(L, foot); for (let x = L; x <= R + 12; x += 12) c.lineTo(x, y + (Math.sin((x - cx) / (150 * s * k) + i * 2.3) * 21 + Math.sin((x - cx) / (63 * s * k) + i * 5.1) * 6) * s * k); c.lineTo(R + 12, foot); c.fill();
    } c.globalAlpha = 1;

    // the trail
    const mids: { x: number; y: number; nx: number; ny: number; w: number; s: number }[] = []; for (let dz = -2.9; dz <= 5.4; dz += dz < 2 ? 0.05 : 0.08) mids.push({ ...this.way(v.p + dz, dz), w: this.wide(dz), s: this.s(dz) });
    const strip = (dy: number, f: number) => {
      const edge = (g: number) => mids.map(q => ({ x: q.x + q.nx * q.w * g, y: q.y + q.ny * q.w * g + dy * q.s })); c.beginPath();
      for (const line of [edge(f), edge(-f).reverse()]) line.forEach((q, i) => { const n = line[i + 1]; if (!i || !n) c.lineTo(q.x, q.y); else c.quadraticCurveTo(q.x, q.y, (q.x + n.x) / 2, (q.y + n.y) / 2); }); c.closePath();
    };
    const along = (col: (d: number) => string) => { const g = c.createLinearGradient(0, this.Y(-1), 0, this.Y(5.4)); for (const d of [-1, 0, 1, 2, 3, 4, 4.6, 5, 5.4]) g.addColorStop(Math.max(0, Math.min(1, (this.Y(-1) - this.Y(d)) / (this.Y(-1) - this.Y(5.4)))), col(d)); return g; };
    const seen = (d: number) => Math.max(0, Math.min(1, (5.3 - d) / 1.1));
    c.fillStyle = along(d => `rgba(30,38,35,${0.34 * seen(d)})`); strip(5 * k, 0.53); c.fill();
    for (const [tone, f] of [[EARTH, 0.5], [PATH, 0.45]] as const) { c.fillStyle = along(d => ramp(tone, d).replace("rgb(", "rgba(").replace(")", `,${seen(d)})`)); strip(0, f); c.fill(); }
    // small things beside the trail. The names of the stops are on the inside of the bends, so nothing grows there
    for (let i = Math.floor((v.p - 2.4) / 0.17); i < (v.p + 4.4) / 0.17; i++) { const zz = i * 0.17, dz = zz - v.p, s = this.s(dz) * k, q = this.way(zz, dz), bend = Math.round(zz), out = (zz - bend > -0.36 && zz - bend < 0.26 ? (bend % 2 ? 1 : -1) : rnd(i) > 0.5 ? 1 : -1) * (this.wide(dz) * 0.5 + (12 + rnd(i + 5) * 40) * s), x = q.x + q.nx * out, y = q.y + q.ny * out, dry = this.dry(x, y, 16 * k); if (dry <= 0) continue; c.globalAlpha = dry;
      if (rnd(i + 11) < 0.22) { c.fillStyle = ramp([[0, "#7a8478"], [4, "#4f5b58"]], dz); c.beginPath(); c.ellipse(x, y, (4 + 4 * rnd(i + 2)) * s, 3.4 * s, 0, 0, 7); c.fill(); continue; }
      c.strokeStyle = ramp([[-1, "#6b7f66"], [1, "#566a58"], [4, "#44534f"]], dz); c.lineWidth = 1.7 * s; c.lineCap = "round"; c.beginPath(); for (const a of [-0.5, 0, 0.45]) { const b = a + Math.sin(t * 1.1 + i) * 0.07; c.moveTo(x + a * 5 * s, y); c.quadraticCurveTo(x + a * 7 * s, y - 6 * s, x + b * 17 * s, y - (10 + 5 * rnd(i + 8)) * s); } c.stroke(); } c.globalAlpha = 1;

    if (v.flood > 0.002) this.river(t, L, R);
    if (v.camp > 0.01) this.tent(t);

    // trees, far ones first, with thin mist between them
    const list: { dz: number; draw: () => void }[] = [], fog = (dz: number, from: number) => Math.max(0, Math.min(1, (dz - from) / 4.4)) * 0.78, there = (dz: number) => Math.max(0, Math.min(1, (5.3 - dz) * 1.4));
    const shade = (x: number, y: number, h: number, w: number) => { c.fillStyle = "rgba(20,28,26,.36)"; c.beginPath(); c.ellipse(x - h * 0.03 * this.moon, y, h * w, h * 0.032, 0, 0, 7); c.fill(); };
    const each = 0.36, rows = Math.max(1, Math.ceil(((R - L) / 2 - U * 0.4) / (U * 0.3)));
    if (v.wood < 1) for (let i = Math.floor((v.p + 5.3) / each); i >= Math.floor((v.p - 2.6) / each); i--) for (let j = 0; j < rows; j++) {
      const dz = i * each - v.p, s = this.s(dz) * k, id = i * 17 + j * 5, x = cx + ((i + j) % 2 ? 1 : -1) * U * (0.43 + j * 0.3 + rnd(id) * 0.2) * Math.pow(0.97, Math.max(0, dz)); if (x < L - 60 || x > R + 60) continue;
      const h = (100 + 66 * rnd(id + 1)) * s, y = this.Y(dz) + (6 + 20 * rnd(id + 2)) * s, kind = rnd(id + 4) < 0.3 ? "round" : "pine", look = Math.floor(rnd(id + 6) * 4), sway = Math.sin(t * 0.55 + id) * 0.014, f = fog(dz, 0.6), dry = this.dry(x, y, 12 * k); if (dry <= 0) continue;
      list.push({ dz, draw: () => { c.globalAlpha = there(dz) * (1 - v.wood) * dry; shade(x, y, h, 0.2); stand(c, dpr, kind, look, "night", x, y, h, sway, 1, flip); if (f > 0.03) stand(c, dpr, kind, look, "mist", x, y, h, sway, f, flip); } });
    }
    if (v.wood > 0) for (let j = 0; j < this.mine.length; j++) {
      const dz = this.away(j); if (dz < -0.2) continue; if (dz > 5.4) break;
      const m = this.mine[j], q = this.spot(m, dz), h = this.height(m, j) * q.s, near = Math.max(0, 1 - Math.abs(j - v.pick)), sway = Math.sin(t * 0.55 + j * 1.7) * 0.012, f = fog(dz, 0.5), a = there(dz) * Math.max(0, Math.min(1, 1 + (dz - FRONT) / 0.14)) * v.wood; if (h < 1 || a <= 0) continue;
      list.push({ dz, draw: () => {
        c.globalAlpha = a; if (near > 0.01) { const g = c.createRadialGradient(q.x, q.y - h * 0.45, 0, q.x, q.y - h * 0.45, h * 0.95); g.addColorStop(0, `rgba(167,192,128,${0.26 * near})`); g.addColorStop(1, "rgba(167,192,128,0)"); c.fillStyle = g; c.fillRect(q.x - h, q.y - h * 1.4, h * 2, h * 1.9); }
        shade(q.x, q.y, h, m.kind === "pine" ? 0.2 : 0.24); if (near < 1) { stand(c, dpr, m.kind, m.look, m.tone, q.x, q.y, h, sway, 1, flip); if (f > 0.03) stand(c, dpr, m.kind, m.look, "mist", q.x, q.y, h, sway, f, flip); } stand(c, dpr, m.kind, m.look, "fresh", q.x, q.y, h, sway, near, flip);
      } });
    }
    list.sort((a, b) => b.dz - a.dz); const veils = [[4.3, 0.1, 70], [3, 0.09, 80], [1.9, 0.07, 90]];
    const veil = ([at, a, tall]: number[]) => { const y = this.Y(at), g = c.createLinearGradient(0, y - tall * k, 0, y + tall * k); g.addColorStop(0, "rgba(150,172,170,0)"); g.addColorStop(0.55, `rgba(150,172,170,${a})`); g.addColorStop(1, "rgba(150,172,170,0)"); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(L, y - tall * k, R - L, tall * 2 * k); };
    for (const q of list) { while (veils.length && q.dz < veils[0][0]) veil(veils.shift()!); q.draw(); } veils.forEach(veil); c.globalAlpha = 1;

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // tiny green lights far away
    for (let i = 0; i < 9; i++) { const a = Math.sin(t * (0.5 + rnd(i) * 0.6) + i * 2.4); if (a < 0) continue; c.globalAlpha = a * 0.5; c.fillStyle = "#a7c080"; c.beginPath(); c.arc(cx + (rnd(i + 20) - 0.5) * W + Math.sin(t * 0.3 + i) * 16, H * (0.42 + rnd(i + 40) * 0.36) + Math.cos(t * 0.4 + i) * 12, 1.4, 0, 7); c.fill(); } c.globalAlpha = 1;
    const foot = c.createLinearGradient(0, H * 0.74, 0, H); foot.addColorStop(0, "rgba(35,42,46,0)"); foot.addColorStop(0.72, "rgba(35,42,46,.82)"); foot.addColorStop(1, "rgba(35,42,46,.92)"); c.fillStyle = foot; c.fillRect(0, H * 0.74, W, H * 0.26);
    if (v.dim > 0.002) this.clearing(v.dim);
  }
  /** Nothing but soft evening light, so numbers and words can be read from far away. */
  private clearing(a: number) {
    const { c, W, H, cx } = this, r = Math.max(W, H) * 0.62, g = c.createRadialGradient(cx, H * 0.4, 0, cx, H * 0.4, r); g.addColorStop(0, "#364247"); g.addColorStop(0.55, "#2f393e"); g.addColorStop(1, "#293136"); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  }

  /** The near and the far shore of the river, on the trail. */
  private shores(flood: number) { const mid = (RIVER[0] + RIVER[1]) / 2, half = ((RIVER[1] - RIVER[0]) / 2) * flood; return [this.Y(mid - half - this.v.p), this.Y(mid + half - this.v.p)]; }
  private bank(x: number, y: number, ph: number, flood: number) { const k = this.U / 390, q = x - this.cx; return y + q * 0.045 + (Math.sin(q / (74 * k) + ph) * 9 + Math.sin(q / (31 * k) + ph * 3) * 3) * k * flood; }
  /** Nothing grows in the river or right beside it. 1 on dry land, and where the water comes it goes to 0. */
  private dry(x: number, y: number, pad: number) { const { flood } = this.v; if (flood < 0.002) return 1; const [a, b] = this.shores(1); return y > this.bank(x, b, 1.3, 1) - pad && y < this.bank(x, a, 0.2, 1) + pad ? 1 - flood : 1; }
  private river(t: number, L: number, R: number) {
    const { c, v } = this, k = this.U / 390, [a, b] = this.shores(v.flood), edge = (x: number, y: number, ph: number) => this.bank(x, y, ph, v.flood);
    const shape = (pad: number) => { c.beginPath(); for (let x = L; x <= R + 10; x += 10) c[x === L ? "moveTo" : "lineTo"](x, edge(x, b, 1.3) - pad); for (let x = R + 10; x >= L - 10; x -= 10) c.lineTo(x, edge(x, a, 0.2) + pad); c.closePath(); };
    c.fillStyle = "#2b3735"; shape(6 * k * v.flood); c.fill();
    const g = c.createLinearGradient(0, b, 0, a); g.addColorStop(0, "#3b5360"); g.addColorStop(1, "#334955"); c.fillStyle = g; shape(0); c.fill(); c.save(); shape(0); c.clip();
    for (const [y, ph, up] of [[b, 1.3, 7], [a, 0.2, -7]]) { c.strokeStyle = "rgba(127,187,179,.2)"; c.lineWidth = 2 * k; c.beginPath(); for (let x = L; x <= R + 10; x += 10) c[x === L ? "moveTo" : "lineTo"](x, edge(x, y, ph) + (up + Math.sin(x / (23 * k) + t * 0.9) * 1.6) * k * v.flood); c.stroke(); } // the water touches both banks
    c.lineCap = "round"; for (let i = 0; i < 15; i++) { const f = (i + 0.5) / 15, y = b + (a - b) * f, sp = 26 + 34 * rnd(i), len = (46 + 90 * rnd(i + 4)) * k, span = R - L + 260, x = L - 130 + (((i * 0.618) % 1) * span + t * sp) % span; c.strokeStyle = `rgba(127,187,179,${0.14 + 0.2 * rnd(i + 2)})`; c.lineWidth = (1.4 + 1.6 * f) * k;
      const at = (q: number) => { const X = x + (q / 8) * len; return [X, edge(X, y, 0.7) + Math.sin(q * 0.9 + t * 1.6 + i) * 2.2 * k]; }; c.beginPath(); for (let q = 0; q < 8; q++) { const [x1, y1] = at(q), [x2, y2] = at(q + 1); if (q) c.quadraticCurveTo(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2); else c.moveTo(x1, y1); } c.stroke(); } c.restore();
    const n = v.planks; if (n <= 0) return;
    const seen = Math.min(PLANKS, Math.ceil(n)), box = (i: number) => { const q = this.span(i), next = this.span(i + 1); return { ...q, w: this.wide(q.dz) * 1.34, gap: q.y - next.y }; };
    for (const pass of [0, 1]) { c.save(); if (!pass) { shape(0); c.clip(); } for (let i = seen - 1; i >= 0; i--) { // shadows first, only on the water, then wood
      const q = box(i), f = Math.min(1, n - i), drop = pass ? (1 - easeOut(f)) * -46 * q.s : 9 * q.s, odd = (rnd(i) - 0.5) * 5 * q.s;
      c.save(); c.globalAlpha = Math.min(1, f * 1.6); c.translate(q.x + (pass ? 0 : 5 * q.s), q.y + drop); c.rotate(q.tilt * 0.5);
      if (pass) { c.fillStyle = "#7f6b49"; c.beginPath(); c.roundRect(-q.w / 2 + odd, -q.gap * 0.32, q.w, q.gap * 0.92, q.gap * 0.2); c.fill(); }
      c.fillStyle = pass ? mix("#ab9267", "#d2ba8b", rnd(i + 60)) : "rgba(24,32,36,.34)"; c.beginPath(); c.roundRect(-q.w / 2 + odd, -q.gap * 0.42, q.w, q.gap * (pass ? 0.8 : 1.1), q.gap * 0.2); c.fill();
      if (pass) { c.fillStyle = "rgba(70,58,38,.55)"; for (const e of [-0.4, 0.4]) { c.beginPath(); c.arc(q.w * e + odd, -q.gap * 0.02, Math.max(0.8, 1.3 * q.s * this.v.zoom * 0.6), 0, 7); c.fill(); } } c.restore();
    } c.restore(); }
  }

  private tent(t: number) {
    const { c, v } = this, k = this.U / 390, x = this.cx + this.U * CAMP, y = this.Y(0.02), s = 74 * k; c.save(); c.globalAlpha = v.camp;
    const fl = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1), g = c.createRadialGradient(x - s * 1.4, y - 6 * k, 0, x - s * 1.4, y - 6 * k, s * 1.9); g.addColorStop(0, `rgba(230,152,117,${0.34 * fl})`); g.addColorStop(1, "rgba(230,152,117,0)"); c.fillStyle = g; c.fillRect(x - s * 3.6, y - s * 2, s * 4.2, s * 3.4);
    c.fillStyle = "rgba(30,38,35,.4)"; c.beginPath(); c.ellipse(x, y + 3 * k, s * 1.12, s * 0.13, 0, 0, 7); c.fill();
    c.lineJoin = "round"; c.fillStyle = "#7d8c72"; c.beginPath(); c.moveTo(x - s * 0.98, y); c.quadraticCurveTo(x - s * 0.36, y - s * 0.4, x - s * 0.08, y - s * 1.02); c.quadraticCurveTo(x + s * 0.4, y - s * 0.42, x + s, y); c.closePath(); c.fill();
    c.fillStyle = "#93a386"; c.beginPath(); c.moveTo(x - s * 0.98, y); c.quadraticCurveTo(x - s * 0.36, y - s * 0.4, x - s * 0.08, y - s * 1.02); c.lineTo(x + s * 0.3, y); c.closePath(); c.fill();
    const o = c.createLinearGradient(0, y - s * 0.7, 0, y); o.addColorStop(0, "#5a5443"); o.addColorStop(1, `rgba(230,152,117,${0.62 * fl})`); c.fillStyle = o; c.beginPath(); c.moveTo(x - s * 0.1, y - s * 0.72); c.quadraticCurveTo(x - s * 0.2, y - s * 0.3, x - s * 0.4, y); c.lineTo(x + s * 0.14, y); c.quadraticCurveTo(x - s * 0.02, y - s * 0.3, x - s * 0.1, y - s * 0.72); c.fill();
    const fx = x - s * 1.4; c.strokeStyle = "#6d5f49"; c.lineWidth = 5 * k; c.lineCap = "round"; c.beginPath(); c.moveTo(fx - 13 * k, y + 2 * k); c.lineTo(fx + 13 * k, y - 4 * k); c.moveTo(fx - 13 * k, y - 4 * k); c.lineTo(fx + 13 * k, y + 2 * k); c.stroke();
    for (const [w, h, col] of [[11, 30, "#e69875"], [6, 18, "#f0c9a0"]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(fx - w * k, y - 4 * k); c.quadraticCurveTo(fx - w * 1.1 * k, y - h * 0.5 * k, fx + Math.sin(t * 6) * 3 * k, y - h * fl * k); c.quadraticCurveTo(fx + w * 1.2 * k, y - h * 0.45 * k, fx + w * k, y - 4 * k); c.closePath(); c.fill(); }
    c.restore();
  }
}
