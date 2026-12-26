/** The rings of a tree, one for every rep. Jugnu flies along the ring that is being drawn. */
const TAU = Math.PI * 2;
export class Rings {
  total = 10;      // how many rings this set has
  done = 0;        // rings drawn so far, 3.5 is halfway through the fourth
  gold = false;    // the last ring is the "one more"
  rest = 0;        // 0 to 1, how much of the rest is left. Above 0 the rings turn into still water
  private c: CanvasRenderingContext2D; private raf = 0; private dpr = 1; private S = 1; private still = 0; private pulse = 0; private last = 0;
  constructor(private el: HTMLCanvasElement) { this.c = el.getContext("2d")!; this.fit(); this.raf = requestAnimationFrame(this.tick); }
  end() { cancelAnimationFrame(this.raf); }
  fit = () => { const S = this.el.clientWidth, dpr = Math.min(2, devicePixelRatio || 1); if (!S || (S === this.S && dpr === this.dpr)) return; this.S = S; this.dpr = dpr; this.el.width = this.el.height = Math.round(S * dpr); this.draw(); };
  private get gap() { return Math.min(this.S * 0.027, (this.S * 0.29) / Math.max(1, this.total - 1)); }
  private first() { return this.S * 0.45 - this.gap * (this.total - 1); }
  private rad(i: number, a: number) { return (this.first() + this.gap * i) * (1 + 0.02 * Math.sin(3 * a + 0.5 * i) + 0.012 * Math.sin(5 * a + i)); }
  /** Where the pen is right now, on the page. */
  tip() { const r = this.el.getBoundingClientRect(), i = Math.min(this.total - 1, Math.floor(this.done)), a = (this.done - Math.floor(this.done)) * TAU - Math.PI / 2, d = this.rad(i, a) * r.width / this.S; return { x: r.left + r.width / 2 + Math.cos(a) * d, y: r.top + r.height / 2 + Math.sin(a) * d }; }
  /** A soft push outwards when a ring closes. */
  beat() { this.pulse = 1; }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); if (document.hidden) return; const dt = Math.min(0.05, (now - this.last) / 1000 || 0); this.last = now;
    this.pulse = Math.max(0, this.pulse - dt * 2.6); this.still += ((this.rest > 0 ? 1 : 0) - this.still) * Math.min(1, dt * 4); this.draw();
  };
  private draw() {
    const { c, S, total, done } = this, w = Math.max(2, this.gap * 0.42), n = Math.min(total, Math.ceil(done)); c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, S, S); c.translate(S / 2, S / 2); c.lineCap = "round";
    const ring = (i: number, to: number) => { c.beginPath(); const N = Math.max(3, Math.ceil(110 * to)); for (let k = 0; k <= N; k++) { const a = (k / N) * to * TAU - Math.PI / 2, d = this.rad(i, a) * (1 + 0.018 * this.pulse * (i / total)); c[k ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d); } if (to >= 1) c.closePath(); c.stroke(); };
    c.lineWidth = Math.max(1, w * 0.4); for (let i = n; i < total; i++) { c.strokeStyle = this.gold && i === total - 1 ? "rgba(219,188,127,.34)" : "rgba(211,198,170,.12)"; ring(i, 1); }
    c.lineWidth = w; for (let i = 0; i < n; i++) { const g = this.gold && i === total - 1, a = 0.34 + 0.66 * ((i + 1) / total); c.strokeStyle = g ? "#dbbc7f" : `rgba(${[167, 192, 128].map((v, k) => Math.round(v + ([127, 187, 179][k] - v) * this.still)).join(",")},${a * (1 - 0.55 * this.still)})`; if (g) { c.shadowColor = "rgba(219,188,127,.7)"; c.shadowBlur = 14; } ring(i, Math.min(1, done - i)); c.shadowBlur = 0; }
    if (this.still > 0.02) { c.globalAlpha = this.still; c.lineWidth = 5; c.strokeStyle = "rgba(127,187,179,.18)"; c.beginPath(); c.arc(0, 0, S * 0.485, 0, TAU); c.stroke(); c.strokeStyle = "#7fbbb3"; c.beginPath(); c.arc(0, 0, S * 0.485, -Math.PI / 2, -Math.PI / 2 + Math.max(0.001, this.rest) * TAU); c.stroke(); c.globalAlpha = 1; }
  }
}
