/** Draws the woods. One picture stays behind every screen, and the view moves through it. No React in here. */
type View = {
  p: number;      // where you are on the trail, counted in stops
  lift: number;   // moves the picture up, as a share of the screen height
  zoom: number;   // 1 is normal, more is closer to the stop in front of you
  mid: number;    // 0 to 1, slides the stop in front of you to the middle
  dim: number;    // 0 to 1, quiet woods behind busy screens
  flood: number;  // 0 dry, 1 a river over the trail
  planks: number; // planks laid on the bridge, 0 to 20
  camp: number;   // 0 to 1, a tent beside the trail on rest days
  grow: number;   // 0 to 1, the new tree after a workout
};
type Tween = { k: keyof View; from: number; to: number; t0: number; ms: number; f: (x: number) => number; done: () => void };
export const PLANKS = 20;
const RIVER = [0.42, 1.62] as const; // the river lies between these two points of the trail
const SHRINK = 0.8, STEP = 0.1185;   // each stop further away is smaller, and closer to the next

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
const TREES: [number, string][] = [[-1, "#2b3834"], [0.4, "#30403a"], [2.4, "#364743"], [5.4, "#404d50"]];
const PATH: [number, string][] = [[-1, "#d3c6aa"], [1, "#c9bd9f"], [3.4, "#a5a58d"], [5.4, "#737d74"]];

export function pine(c: CanvasRenderingContext2D, x: number, y: number, h: number, sway = 0) {
  const w = h * 0.46, k = (f: number) => sway * f * f * h;
  c.beginPath(); c.moveTo(x + k(1), y - h);
  for (const [a, b] of [[0.27, 0.6], [0.16, 0.62], [0.4, 0.31], [0.26, 0.33], [0.5, 0]]) c.lineTo(x + a * w + k(b), y - b * h);
  for (const [a, b] of [[0.5, 0], [0.26, 0.33], [0.4, 0.31], [0.16, 0.62], [0.27, 0.6]]) c.lineTo(x - a * w + k(b), y - b * h);
  c.closePath(); c.lineJoin = "round"; c.lineWidth = h * 0.045; c.fill(); c.stroke();
}
export function roundTree(c: CanvasRenderingContext2D, x: number, y: number, h: number, sway = 0) {
  const r = h * 0.34, X = x + sway * h * 0.7;
  c.beginPath(); c.moveTo(x - h * 0.035, y); c.lineTo(X - h * 0.02, y - h * 0.5); c.lineTo(X + h * 0.02, y - h * 0.5); c.lineTo(x + h * 0.035, y); c.closePath(); c.fill();
  c.beginPath(); c.ellipse(X, y - h * 0.62, r, r * 1.12, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(X - r * 0.55, y - h * 0.46, r * 0.62, r * 0.6, 0, 0, 7); c.ellipse(X + r * 0.55, y - h * 0.46, r * 0.62, r * 0.6, 0, 0, 7); c.fill();
}

export class Scene {
  v: View = { p: 0, lift: 0, zoom: 1, mid: 0, dim: 0, flood: 0, planks: 0, camp: 0, grow: 0 };
  W = 1; H = 1; U = 1; cx = 0;
  private watchers = new Set<() => void>();
  tall = true; // the kind of tree that grows after a workout
  moon = 1;    // which side of the sky it is on
  start = 0;   // where today's first stop is. After a river it lies on the far bank
  private c: CanvasRenderingContext2D; private tw: Tween[] = []; private raf = 0; private dpr = 1; private calm = false;
  constructor(private el: HTMLCanvasElement) {
    this.c = el.getContext("2d")!; this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.size(); this.raf = requestAnimationFrame(this.tick);
  }
  end() { cancelAnimationFrame(this.raf); }
  /** Runs after every picture, so buttons can stay on the trail. Call the returned function to stop. */
  watch(f: () => void) { this.watchers.add(f); return () => { this.watchers.delete(f); }; }
  size = () => {
    const r = this.el.getBoundingClientRect(); this.dpr = Math.min(2, devicePixelRatio || 1);
    this.W = r.width; this.H = r.height; this.U = Math.min(this.W, Math.max(330, this.H * 0.56), 480); this.cx = this.W / 2;
    this.el.width = Math.round(this.W * this.dpr); this.el.height = Math.round(this.H * this.dpr);
  };
  set(v: Partial<View>) { this.tw = this.tw.filter(t => !(t.k in v)); Object.assign(this.v, v); }
  to(v: Partial<View>, ms = 900, how: "inOut" | "out" | "spring" = "inOut"): Promise<void> {
    const f = how === "out" ? easeOut : how === "spring" ? spring : easeInOut, t0 = performance.now(), keys = Object.keys(v) as (keyof View)[];
    this.tw = this.tw.filter(t => { const hit = keys.includes(t.k); if (hit) t.done(); return !hit; });
    return Promise.all(keys.map(k => new Promise<void>(done => this.tw.push({ k, from: this.v[k], to: v[k]!, t0, ms: this.calm ? 1 : ms, f, done })))).then(() => {});
  }

  /** The trail seen from above the path: y goes up and shrinks with distance, x swings from side to side. */
  private s = (dz: number) => Math.pow(SHRINK, dz);
  private Y = (dz: number) => {
    const y0 = this.H * 0.742, far = y0 - (STEP / (1 - SHRINK)) * this.H;
    return dz < 0 ? y0 + this.H * (0.1322 * -dz + 0.062 * dz * dz) : far + (y0 - far) * this.s(dz);
  };
  private X = (z: number, dz: number) => this.cx - Math.cos(Math.PI * z) * this.U * 0.158 * (dz < 0 ? 1 / (1 + 0.75 * dz * dz) : Math.pow(0.93, dz));
  private wide = (dz: number) => 46 * (this.U / 390) * Math.pow(0.74, dz);
  private eye() { return { x: this.X(this.v.p, 0), y: this.Y(0) }; }
  /** Where a point of the trail is on the screen right now. */
  place(z: number) {
    const dz = z - this.v.p, e = this.eye(), k = this.v.zoom, x = this.X(z, dz), y = this.Y(dz);
    return { x: e.x + (x - e.x) * k + (this.cx - e.x) * this.v.mid, y: e.y + (y - e.y) * k + this.v.lift * this.H, s: this.s(dz) * k * (this.U / 390), dz, side: Math.round(z) % 2 ? 1 : -1, fade: Math.max(0, Math.min(1, (5.6 - dz) * 2)) * Math.max(0, Math.min(1, (dz + 1) * 3)) };
  }
  /** Where today's nth stop is on the screen. */
  stop(i: number) { return this.place(this.start + i); }
  /** The bridge is one straight line between the two ends of the trail, before the camera is applied. */
  private span(n: number) {
    const a = RIVER[0] - 0.05, b = RIVER[1] + 0.05, z = a + ((n + 0.5) / PLANKS) * (b - a), A = a - this.v.p, B = b - this.v.p, dz = z - this.v.p, y = this.Y(dz), f = (y - this.Y(A)) / (this.Y(B) - this.Y(A));
    return { x: this.X(a, A) + (this.X(b, B) - this.X(a, A)) * f, y, dz, s: this.s(dz) * (this.U / 390), tilt: Math.atan2(this.X(b, B) - this.X(a, A), this.Y(A) - this.Y(B)) };
  }
  /** Where the nth plank is on the screen. */
  plank(n: number) { const q = this.span(n), e = this.eye(), k = this.v.zoom; return { x: e.x + (q.x - e.x) * k + (this.cx - e.x) * this.v.mid, y: e.y + (q.y - e.y) * k + this.v.lift * this.H, s: q.s * k }; }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick); if (document.hidden) return;
    this.tw = this.tw.filter(w => { const x = Math.min(1, (t - w.t0) / w.ms); if (x > 0) this.v[w.k] = w.from + (w.to - w.from) * w.f(x); if (x >= 1) { this.v[w.k] = w.to; w.done(); } return x < 1; });
    this.draw(this.calm ? 0 : t / 1000); this.watchers.forEach(f => f());
  };

  private draw(t: number) {
    const { c, W, H, U, cx, v } = this, k = U / 390, up = v.lift * H; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, "#262e33"); sky.addColorStop(0.55, "#2d353b"); sky.addColorStop(1, "#38454a"); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // stars
    c.fillStyle = "#d3c6aa"; for (let i = 0; i < 46; i++) { const x = rnd(i) * W, y = rnd(i + 90) * H * 0.3 + up * 0.25; c.globalAlpha = 0.1 + 0.24 * rnd(i + 7) * (0.6 + 0.4 * Math.sin(t * 0.8 + i)); c.beginPath(); c.arc(x, y, 0.7 + rnd(i + 3) * 0.7, 0, 7); c.fill(); } c.globalAlpha = 1;
    // moon
    const mx = cx + U * 0.315 * this.moon, my = H * 0.2 + up * (up < 0 ? 1.25 : -1.2), mr = 27 * k, halo = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5); halo.addColorStop(0, "rgba(230,220,195,.17)"); halo.addColorStop(1, "rgba(230,220,195,0)"); c.fillStyle = halo; c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    c.fillStyle = "#ddd2b6"; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill(); c.fillStyle = "rgba(120,120,100,.16)"; for (const [a, b, r] of [[-0.3, -0.25, 0.2], [0.32, 0.12, 0.27], [-0.12, 0.42, 0.15]]) { c.beginPath(); c.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); c.fill(); }

    // the camera: zoom towards the stop in front of you
    const e = this.eye(), z = v.zoom; const side = (cx - e.x) * v.mid; c.setTransform(this.dpr * z, 0, 0, this.dpr * z, this.dpr * (e.x - e.x * z + side), this.dpr * (e.y - e.y * z + up));
    const L = Math.min(-20, e.x - (e.x + side) / z - 20), R = Math.max(W + 20, e.x + (W - e.x - side) / z + 20);
    // two far ridges with small trees
    const ridge = (y: number, a: number, f: number, ph: number, col: string, tree: string, n: number) => {
      const top = (x: number) => y + Math.sin((x - cx) / (118 * f) + ph) * a + Math.sin((x - cx) / (47 * f) + ph * 2.1) * a * 0.35;
      c.fillStyle = c.strokeStyle = tree; for (let i = 0; i < n; i++) { const x = cx + ((i + rnd(i + ph * 9)) / n - 0.5) * (W + 160), away = Math.abs(x - cx) / U; if (away < 0.16) continue; pine(c, x, top(x) + 6 * k, (24 + 26 * rnd(i + ph)) * k, Math.sin(t * 0.5 + i) * 0.012); }
      c.fillStyle = col; c.beginPath(); c.moveTo(L, H * 1.2); for (let x = L; x <= R + 14; x += 14) c.lineTo(x, top(x)); c.lineTo(R + 14, H * 1.2); c.fill();
    };
    const far = this.Y(5.45); ridge(far - 26 * k - v.p * 1.5, 13 * k, 1.5, 0.6 + v.p * 0.03, "#313b40", "#39444a", Math.ceil(W / 34)); ridge(far - 2 * k, 10 * k, 1, 2.1 + v.p * 0.05, "#343f44", "#3d484d", Math.ceil(W / 30));

    // the ground, in soft folds that come towards you as you walk
    const fold = 0.92; for (let i = Math.ceil((v.p + 5.6) / fold); i >= Math.floor((v.p - 2.9) / fold); i--) {
      const dz = i * fold - v.p, s = this.s(dz), y = this.Y(dz), a = Math.min(1, (5.6 - dz) * 1.6); if (a <= 0) continue;
      c.globalAlpha = a; const g = c.createLinearGradient(0, y - 24 * s * k, 0, y + 150 * s * k); g.addColorStop(0, ramp(GROUND, dz - 0.7)); g.addColorStop(1, ramp(GROUND, dz + 0.5)); c.fillStyle = g;
      c.beginPath(); c.moveTo(L, H * 1.4); for (let x = L; x <= R + 12; x += 12) c.lineTo(x, y + (Math.sin((x - cx) / (150 * s * k) + i * 2.3) * 21 + Math.sin((x - cx) / (63 * s * k) + i * 5.1) * 6) * s * k); c.lineTo(R + 12, H * 1.4); c.fill();
    } c.globalAlpha = 1;

    // the trail
    const pts: { x: number; y: number; w: number; dz: number; nx: number; ny: number }[] = [];
    for (let dz = -2.9; dz <= 5.4; dz += dz < 2 ? 0.05 : 0.08) pts.push({ x: this.X(v.p + dz, dz), y: this.Y(dz), w: this.wide(dz), dz, nx: 0, ny: 0 });
    pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; q.nx = -(b.y - a.y) / d; q.ny = (b.x - a.x) / d; });
    const strip = (dy: number, f: number) => { c.beginPath(); pts.forEach((q, i) => c[i ? "lineTo" : "moveTo"](q.x + q.nx * q.w * f, q.y + q.ny * q.w * f + dy * this.s(q.dz))); for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; c.lineTo(q.x - q.nx * q.w * f, q.y - q.ny * q.w * f + dy * this.s(q.dz)); } c.closePath(); };
    const along = (col: (d: number) => string) => { const g = c.createLinearGradient(0, this.Y(-1), 0, this.Y(5.4)); for (const d of [-1, 0, 1, 2, 3, 4, 4.6, 5, 5.4]) g.addColorStop(Math.max(0, Math.min(1, (this.Y(-1) - this.Y(d)) / (this.Y(-1) - this.Y(5.4)))), col(d)); return g; };
    const seen = (d: number) => Math.max(0, Math.min(1, (5.3 - d) / 1.1));
    c.fillStyle = along(d => `rgba(30,38,35,${0.34 * seen(d)})`); strip(5 * k, 0.53); c.fill();
    c.fillStyle = along(d => ramp(PATH, d).replace("rgb(", "rgba(").replace(")", `,${seen(d)})`)); strip(0, 0.5); c.fill();
    // small things beside the trail
    for (let i = Math.floor((v.p - 2.4) / 0.17); i < (v.p + 4.4) / 0.17; i++) { const zz = i * 0.17, dz = zz - v.p, s = this.s(dz) * k, side = rnd(i) > 0.5 ? 1 : -1, x = this.X(zz, dz) + side * (this.wide(dz) * 0.5 + (10 + rnd(i + 5) * 40) * s), y = this.Y(dz) + 4 * s;
      if (rnd(i + 11) < 0.22) { c.fillStyle = ramp([[0, "#7a8478"], [4, "#4f5b58"]], dz); c.beginPath(); c.ellipse(x, y, (4 + 4 * rnd(i + 2)) * s, 3.4 * s, 0, 0, 7); c.fill(); continue; }
      c.strokeStyle = ramp([[-1, "#6b7f66"], [1, "#566a58"], [4, "#44534f"]], dz); c.lineWidth = 1.7 * s; c.lineCap = "round"; c.beginPath(); for (const a of [-0.5, 0, 0.45]) { const b = a + Math.sin(t * 1.1 + i) * 0.07; c.moveTo(x + a * 5 * s, y); c.quadraticCurveTo(x + a * 7 * s, y - 6 * s, x + b * 17 * s, y - (10 + 5 * rnd(i + 8)) * s); } c.stroke(); }

    if (v.flood > 0.002) this.river(t, L, R);
    if (v.camp > 0.01) this.tent(t);

    // trees, far ones first
    const each = 0.36, rows = Math.max(1, Math.ceil(((R - L) / 2 - U * 0.4) / (U * 0.3))); let mist = false;
    for (let i = Math.floor((v.p + 5.3) / each); i >= Math.floor((v.p - 2.6) / each); i--) {
      const dz = i * each - v.p, s = this.s(dz) * k; if (!mist && dz < 2.6) { mist = true; const y = this.Y(3.1), g = c.createLinearGradient(0, y - 60 * k, 0, y + 60 * k); g.addColorStop(0, "rgba(160,180,176,0)"); g.addColorStop(0.5, "rgba(160,180,176,.07)"); g.addColorStop(1, "rgba(160,180,176,0)"); c.fillStyle = g; c.fillRect(L, y - 60 * k, R - L, 120 * k); }
      for (let j = 0; j < rows; j++) { const id = i * 17 + j * 5, side = (i + j) % 2 ? 1 : -1, off = U * (0.43 + j * 0.3 + rnd(id) * 0.2) * Math.pow(0.97, Math.max(0, dz)), x = cx + side * off; if (x < L - 60 || x > R + 60) continue;
        const h = (92 + 62 * rnd(id + 1)) * s, y = this.Y(dz) + (6 + 20 * rnd(id + 2)) * s; c.globalAlpha = Math.max(0, Math.min(1, (5.3 - dz) * 1.4)); c.fillStyle = c.strokeStyle = ramp(TREES, dz + 0.5 * rnd(id + 3));
        (rnd(id + 4) < 0.24 ? roundTree : pine)(c, x, y, h, Math.sin(t * 0.55 + id) * 0.014); }
    } c.globalAlpha = 1;

    if (v.grow > 0.001) { const x = this.X(v.p, 0), y = this.Y(0) + 34 * k, h = 250 * k * v.grow; const g = c.createRadialGradient(x, y - h * 0.5, 0, x, y - h * 0.5, h * 0.95); g.addColorStop(0, "rgba(167,192,128,.24)"); g.addColorStop(1, "rgba(167,192,128,0)"); c.fillStyle = g; c.fillRect(x - h, y - h * 1.6, h * 2, h * 2.2);
      c.fillStyle = "rgba(30,38,35,.4)"; c.beginPath(); c.ellipse(x, y, h * 0.3, h * 0.045, 0, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = "#8fae78"; (this.tall ? pine : roundTree)(c, x, y, h, Math.sin(t * 0.7) * 0.012); c.save(); c.beginPath(); c.rect(x - h, y - h * 1.2, h, h * 1.3); c.clip(); c.fillStyle = c.strokeStyle = "#a7c080"; (this.tall ? pine : roundTree)(c, x, y, h, Math.sin(t * 0.7) * 0.012); c.restore(); }

    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // tiny green lights far away
    for (let i = 0; i < 9; i++) { const a = Math.sin(t * (0.5 + rnd(i) * 0.6) + i * 2.4); if (a < 0) continue; c.globalAlpha = a * 0.5; c.fillStyle = "#a7c080"; c.beginPath(); c.arc(cx + (rnd(i + 20) - 0.5) * W + Math.sin(t * 0.3 + i) * 16, H * (0.42 + rnd(i + 40) * 0.36) + Math.cos(t * 0.4 + i) * 12, 1.4, 0, 7); c.fill(); } c.globalAlpha = 1;
    const foot = c.createLinearGradient(0, H * 0.74, 0, H); foot.addColorStop(0, "rgba(35,42,46,0)"); foot.addColorStop(1, "rgba(35,42,46,.86)"); c.fillStyle = foot; c.fillRect(0, H * 0.74, W, H * 0.26);
    if (v.dim > 0.002) { c.fillStyle = `rgba(41,49,54,${v.dim})`; c.fillRect(0, 0, W, H); }
  }

  private river(t: number, L: number, R: number) {
    const { c, cx, v } = this, k = this.U / 390, mid = (RIVER[0] + RIVER[1]) / 2, half = ((RIVER[1] - RIVER[0]) / 2) * v.flood, a = this.Y(mid - half - v.p), b = this.Y(mid + half - v.p);
    const edge = (x: number, y: number, ph: number) => y + (x - cx) * 0.045 + (Math.sin((x - cx) / (74 * k) + ph) * 9 + Math.sin((x - cx) / (31 * k) + ph * 3) * 3) * k * v.flood;
    const shape = (pad: number) => { c.beginPath(); for (let x = L; x <= R + 10; x += 10) c[x === L ? "moveTo" : "lineTo"](x, edge(x, b, 1.3) - pad); for (let x = R + 10; x >= L - 10; x -= 10) c.lineTo(x, edge(x, a, 0.2) + pad); c.closePath(); };
    c.fillStyle = "#2b3735"; shape(6 * k * v.flood); c.fill();
    const g = c.createLinearGradient(0, b, 0, a); g.addColorStop(0, "#3b5360"); g.addColorStop(1, "#334955"); c.fillStyle = g; shape(0); c.fill(); c.save(); shape(0); c.clip();
    c.lineCap = "round"; for (let i = 0; i < 15; i++) { const f = (i + 0.5) / 15, y = b + (a - b) * f, sp = 26 + 34 * rnd(i), len = (46 + 90 * rnd(i + 4)) * k, span = R - L + 260, x = L - 130 + ((rnd(i + 9) * span + t * sp) % span); c.strokeStyle = `rgba(127,187,179,${0.14 + 0.2 * rnd(i + 2)})`; c.lineWidth = (1.4 + 1.6 * f) * k;
      c.beginPath(); for (let q = 0; q <= 8; q++) { const X = x + (q / 8) * len; c[q ? "lineTo" : "moveTo"](X, edge(X, y, 0.7) + Math.sin(q * 0.9 + t * 1.6 + i) * 2.2 * k); } c.stroke(); } c.restore();
    const n = v.planks; if (n <= 0) return;
    const seen = Math.min(PLANKS, Math.ceil(n)), box = (i: number) => { const q = this.span(i), next = this.span(i + 1); return { ...q, w: this.wide(q.dz) * 1.34, gap: q.y - next.y }; };
    for (const pass of [0, 1]) for (let i = seen - 1; i >= 0; i--) { // shadows on the water first, then wood
      const q = box(i), f = Math.min(1, n - i), drop = pass ? (1 - easeOut(f)) * -46 * q.s : 9 * q.s, odd = (rnd(i) - 0.5) * 5 * q.s;
      c.save(); c.globalAlpha = Math.min(1, f * 1.6); c.translate(q.x + (pass ? 0 : 5 * q.s), q.y + drop); c.rotate(q.tilt * 0.5);
      if (pass) { c.fillStyle = "#7f6b49"; c.beginPath(); c.roundRect(-q.w / 2 + odd, -q.gap * 0.32, q.w, q.gap * 0.92, q.gap * 0.2); c.fill(); }
      c.fillStyle = pass ? mix("#ab9267", "#d2ba8b", rnd(i + 60)) : "rgba(24,32,36,.34)"; c.beginPath(); c.roundRect(-q.w / 2 + odd, -q.gap * 0.42, q.w, q.gap * (pass ? 0.8 : 1.1), q.gap * 0.2); c.fill();
      if (pass) { c.fillStyle = "rgba(70,58,38,.55)"; for (const e of [-0.4, 0.4]) { c.beginPath(); c.arc(q.w * e + odd, -q.gap * 0.02, Math.max(0.8, 1.3 * q.s * this.v.zoom * 0.6), 0, 7); c.fill(); } } c.restore();
    }
  }

  private tent(t: number) {
    const { c, v } = this, k = this.U / 390, x = this.cx + this.U * 0.17, y = this.Y(0.12), s = 82 * k; c.save(); c.globalAlpha = v.camp;
    const fl = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1), g = c.createRadialGradient(x - s * 1.55, y - 6 * k, 0, x - s * 1.55, y - 6 * k, s * 1.9); g.addColorStop(0, `rgba(230,152,117,${0.34 * fl})`); g.addColorStop(1, "rgba(230,152,117,0)"); c.fillStyle = g; c.fillRect(x - s * 3.6, y - s * 2, s * 4.2, s * 3.4);
    c.fillStyle = "rgba(30,38,35,.4)"; c.beginPath(); c.ellipse(x, y + 3 * k, s * 1.12, s * 0.13, 0, 0, 7); c.fill();
    c.lineJoin = "round"; c.fillStyle = "#7d8c72"; c.beginPath(); c.moveTo(x - s * 0.98, y); c.quadraticCurveTo(x - s * 0.36, y - s * 0.4, x - s * 0.08, y - s * 1.02); c.quadraticCurveTo(x + s * 0.4, y - s * 0.42, x + s, y); c.closePath(); c.fill();
    c.fillStyle = "#93a386"; c.beginPath(); c.moveTo(x - s * 0.98, y); c.quadraticCurveTo(x - s * 0.36, y - s * 0.4, x - s * 0.08, y - s * 1.02); c.lineTo(x + s * 0.3, y); c.closePath(); c.fill();
    const o = c.createLinearGradient(0, y - s * 0.7, 0, y); o.addColorStop(0, "#5a5443"); o.addColorStop(1, `rgba(230,152,117,${0.62 * fl})`); c.fillStyle = o; c.beginPath(); c.moveTo(x - s * 0.1, y - s * 0.72); c.quadraticCurveTo(x - s * 0.2, y - s * 0.3, x - s * 0.4, y); c.lineTo(x + s * 0.14, y); c.quadraticCurveTo(x - s * 0.02, y - s * 0.3, x - s * 0.1, y - s * 0.72); c.fill();
    const fx = x - s * 1.55; c.strokeStyle = "#6d5f49"; c.lineWidth = 5 * k; c.lineCap = "round"; c.beginPath(); c.moveTo(fx - 13 * k, y + 2 * k); c.lineTo(fx + 13 * k, y - 4 * k); c.moveTo(fx - 13 * k, y - 4 * k); c.lineTo(fx + 13 * k, y + 2 * k); c.stroke();
    for (const [w, h, col] of [[11, 30, "#e69875"], [6, 18, "#f0c9a0"]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(fx - w * k, y - 4 * k); c.quadraticCurveTo(fx - w * 1.1 * k, y - h * 0.5 * k, fx + Math.sin(t * 6) * 3 * k, y - h * fl * k); c.quadraticCurveTo(fx + w * 1.2 * k, y - h * 0.45 * k, fx + w * k, y - 4 * k); c.closePath(); c.fill(); }
    c.restore();
  }
}
