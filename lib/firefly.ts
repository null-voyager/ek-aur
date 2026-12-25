/** Jugnu: a small warm light that flies above every screen. */
export type Mood = "rest" | "listen" | "think" | "talk";
type Spot = { x: number; y: number };
export class Firefly {
  mood: Mood = "rest"; level = 0; x = -40; y = 200;
  private c: CanvasRenderingContext2D; private raf = 0; private last = 0; private dpr = 1; private W = 1; private H = 1; private size = 1; private vx = 0; private vy = 0; private glow = 0; private tail: { x: number; y: number; a: number }[] = []; private calm = false; private busy = true;
  private spots: { get: () => Spot | null; hard: boolean; size: number; top: boolean }[] = [];
  private el: HTMLCanvasElement; constructor(el: HTMLCanvasElement) { this.el = el; this.c = el.getContext("2d")!; this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches; this.fit(); this.raf = requestAnimationFrame(this.tick); }
  end() { cancelAnimationFrame(this.raf); }
  fit = () => { this.dpr = Math.min(2, devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight; this.el.width = this.W * this.dpr; this.el.height = this.H * this.dpr; };
  /** Jugnu goes to the newest spot, and a spot in an open sheet ("top") comes before all others. "hard" keeps it exactly there. Call the returned function to let go of it. */
  sit(get: () => Spot | null, { hard = false, size = 1, top = false } = {}) { const s = { get, hard, size, top }; this.spots.splice(top ? this.spots.length : this.spots.filter(x => !x.top).length, 0, s); return () => { this.spots = this.spots.filter(x => x !== s); }; }
  sparkle(n = 14) { for (let i = 0; i < n; i++) this.tail.push({ x: this.x + (Math.random() - 0.5) * 46, y: this.y + (Math.random() - 0.5) * 46, a: 1 }); }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); if (document.hidden || (!this.busy && now - this.last < 30)) return; // breathing softly needs fewer pictures than flying
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016), t = now / 1000; this.last = now;
    let to: Spot | null = null, hard = false; for (let i = this.spots.length - 1; i >= 0 && !to; i--) { const s = this.spots[i]; to = s.get(); hard = s.hard; if (to) this.size += (s.size - this.size) * Math.min(1, dt * 5); }
    if (to) {
      if (hard && Math.hypot(to.x - this.x, to.y - this.y) < 60) { this.x += (to.x - this.x) * 0.55; this.y += (to.y - this.y) * 0.55; this.vx = this.vy = 0; }
      else { const r = this.calm || hard ? 0 : this.mood === "think" ? 13 : this.mood === "listen" ? 2 : 6, sp = this.mood === "think" ? 5.5 : 1.25, tx = to.x + Math.sin(t * sp) * r, ty = to.y + Math.cos(t * sp * (this.mood === "think" ? 1 : 1.34)) * r, k = hard ? 60 : 26, d = hard ? 13 : 8.2; this.vx += ((tx - this.x) * k - this.vx * d) * dt; this.vy += ((ty - this.y) * k - this.vy * d) * dt; this.x += this.vx * dt; this.y += this.vy * dt; }
    }
    this.glow += ((this.mood === "rest" ? 0.1 + 0.08 * Math.sin(t * 2.1) : this.mood === "think" ? 0.3 : 0.25 + this.level) - this.glow) * Math.min(1, dt * 12);
    if (!this.calm && (hard || Math.hypot(this.vx, this.vy) > 40)) this.tail.push({ x: this.x, y: this.y, a: 0.8 });
    this.tail = this.tail.filter(p => (p.a -= dt * 1.5) > 0).slice(-60);
    this.busy = hard || this.mood !== "rest" || this.tail.length > 0 || Math.hypot(this.vx, this.vy) > 30;
    const c = this.c; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.W, this.H); if (!to) return;
    for (const p of this.tail) { c.globalAlpha = p.a * 0.5; c.fillStyle = "#dbbc7f"; c.beginPath(); c.arc(p.x, p.y, 2.6 * p.a * this.size, 0, 7); c.fill(); } c.globalAlpha = 1;
    const R = (30 + 46 * this.glow) * this.size, g = c.createRadialGradient(this.x, this.y, 0, this.x, this.y, R); g.addColorStop(0, "rgba(255,238,190,.95)"); g.addColorStop(0.12, "rgba(235,205,140,.72)"); g.addColorStop(0.4, "rgba(219,188,127,.2)"); g.addColorStop(1, "rgba(219,188,127,0)"); c.fillStyle = g; c.fillRect(this.x - R, this.y - R, R * 2, R * 2);
    c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(this.x, this.y, (3.4 + 1.6 * this.glow) * this.size, 0, 7); c.fill();
    if (this.mood === "listen") for (let i = 0; i < 2; i++) { const q = (t * 0.6 + i / 2) % 1; c.strokeStyle = `rgba(219,188,127,${(1 - q) * 0.4})`; c.lineWidth = 1.5; c.beginPath(); c.arc(this.x, this.y, (16 + q * 34 + this.level * 14) * this.size, 0, 7); c.stroke(); }
  };
}
