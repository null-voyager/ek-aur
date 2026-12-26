/** Trees. Each one is drawn once and kept as a small picture, so a whole forest costs very little. The light always comes from their right. */
import type { Tree } from "./grove.ts";
type Tone = Tree["tone"] | "fresh" | "night" | "mist" | "ridge";
type Paint = { dark: string; mid: string; light: string; rim: string; wood: string; shade: string };
const PAINT: Record<Exclude<Tone, "mist" | "ridge">, Paint> = {
  night: { dark: "#26322e", mid: "#2f3e39", light: "#394b43", rim: "#475d52", wood: "#2a2f2b", shade: "rgba(18,25,24," },
  leaf: { dark: "#3a4f44", mid: "#506a54", light: "#718d63", rim: "#99b27a", wood: "#4d4638", shade: "rgba(22,32,29," },
  teal: { dark: "#33494a", mid: "#456460", light: "#64887d", rim: "#8eae98", wood: "#4a463b", shade: "rgba(20,31,31," },
  olive: { dark: "#43533f", mid: "#5f704e", light: "#839463", rim: "#adbb80", wood: "#50462f", shade: "rgba(28,31,22," },
  fresh: { dark: "#557858", mid: "#7b9e69", light: "#a7c080", rim: "#d3e3ab", wood: "#6b5c42", shade: "rgba(36,54,40," },
};
/** Far away a tree is only a shape in one colour. */
const FLAT: Partial<Record<Tone, string>> = { mist: "#4a5a5c", ridge: "#3b464b" };
const dice = (n: number) => { let s = (n * 7919 + 17) % 2147483647; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; f(); f(); return f; };

/** A pine, drawn upwards from 0,0. Tiers of branches, one over the other. */
function pine(c: CanvasRenderingContext2D, h: number, look: number, p: Paint) {
  const r = dice(look + 1), n = 8 + Math.floor(r() * 3), fat = 0.2 + r() * 0.045, bend = (r() - 0.5) * 0.03 * h;
  const trunk = (to: number) => { c.beginPath(); c.moveTo(-0.028 * h, 0); c.quadraticCurveTo(-0.013 * h, -0.05 * h, -0.012 * h, -0.3 * h); c.lineTo(0.012 * h * to, -0.3 * h); c.quadraticCurveTo(0.013 * h * to, -0.05 * h, 0.03 * h * to, 0); c.closePath(); };
  c.fillStyle = p.wood; trunk(1); c.fill(); c.fillStyle = `${p.shade}.5)`; trunk(0); c.fill();
  for (let i = 0; i < n; i++) {
    const f = i / n, x0 = bend * f * f, yb = -(0.1 + 0.79 * Math.pow(f, 0.92)) * h, base = (fat * Math.pow(1 - f, 0.8) + 0.02) * h, L = base * (0.86 + r() * 0.26), R = base * (0.86 + r() * 0.26), top = Math.max(-h, yb - (0.225 - 0.075 * f) * h), tall = yb - top, dl = (0.004 + r() * 0.022) * h, dr = (0.004 + r() * 0.022) * h, m = 7, cut = Array.from({ length: m * 2 }, r);
    const tier = () => {
      c.beginPath(); c.moveTo(x0, top); c.bezierCurveTo(x0 + R * 0.12, yb - tall * 0.5, x0 + R * 0.5, yb - tall * 0.16, x0 + R, yb + dr);
      for (let k = 0; k < m; k++) { const b = (k + 1) / m, X = (t: number) => x0 + R - t * (R + L), mid = 1 - Math.abs(b - 0.5) * 2; c.quadraticCurveTo(X((k + 0.45) / m), yb - (0.012 + 0.022 * cut[k]) * h * (1 - f * 0.5) + mid * 0.03 * h, X(b), k === m - 1 ? yb + dl : yb + (0.15 + mid * 0.85) * 0.034 * h + cut[k + m] * 0.008 * h); }
      c.bezierCurveTo(x0 - L * 0.5, yb - tall * 0.16, x0 - L * 0.12, yb - tall * 0.5, x0, top); c.closePath();
    };
    const g = c.createLinearGradient(x0 - L, yb, x0 + R, yb - tall * 0.5); g.addColorStop(0, p.dark); g.addColorStop(0.5, p.mid); g.addColorStop(0.86, p.light); g.addColorStop(1, p.rim); tier(); c.fillStyle = g; c.fill();
    // the tier above throws a shadow on this one, and a few needles catch the light
    c.save(); tier(); c.clip(); const s = c.createLinearGradient(0, yb - tall * 0.66, 0, yb + 0.012 * h); s.addColorStop(0, `${p.shade}.5)`); s.addColorStop(0.8, `${p.shade}0)`); c.fillStyle = s; c.fillRect(x0 - L * 1.2, top, (L + R) * 1.2, tall + 0.08 * h);
    c.lineCap = "round"; c.lineWidth = Math.max(0.5, 0.0048 * h); for (let q = 0; q < 12; q++) { const u = r() * 2 - 1, d = Math.sign(u || 1), x = x0 + u * (u > 0 ? R : L) * 0.9, y = yb - (1 - Math.abs(u)) * 0.045 * h * r() - 0.006 * h, len = (0.014 + r() * 0.02) * h; c.strokeStyle = u > 0.1 ? p.rim : p.light; c.globalAlpha = u > 0.1 ? 0.55 : 0.22; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.6 * d, y + len * 0.2, x + len * 0.9 * d, y + len); c.stroke(); } c.restore();
  }
}
/** A round tree: clumps of leaves on a few branches, the back ones first. */
function round(c: CanvasRenderingContext2D, h: number, look: number, p: Paint) {
  const r = dice(look + 5), side = r() > 0.5 ? 1 : -1, wide = 0.94 + r() * 0.24, lean = (r() - 0.5) * 0.05 * h, j = () => (r() - 0.5) * 0.05;
  const clumps = [[-0.2 * side, -0.47, 0.135], [0.215 * side, -0.5, 0.14], [0.02, -0.55, 0.17], [-0.17 * side, -0.68, 0.16], [0.16 * side, -0.71, 0.155], [-0.01, -0.82, 0.15], [0.03 * side, -0.62, 0.16]].map(([x, y, q]) => [(x + j()) * wide * h + lean, (y + j() * 0.6) * h, q * (0.92 + r() * 0.18) * h]);
  const trunk = (to: number) => { c.beginPath(); c.moveTo(-0.048 * h, 0); c.quadraticCurveTo(-0.02 * h, -0.1 * h, -0.016 * h + lean * 0.4, -0.5 * h); c.lineTo(0.016 * h * to + lean * 0.4, -0.5 * h); c.quadraticCurveTo(0.02 * h * to, -0.1 * h, 0.05 * h * to, 0); c.closePath(); };
  c.lineCap = "round"; c.strokeStyle = p.wood; for (const k of [0, 1]) { const [x, y] = clumps[k]; c.lineWidth = 0.021 * h; c.beginPath(); c.moveTo(lean * 0.2, -0.24 * h); c.quadraticCurveTo(x * 0.35, -0.36 * h, x, y); c.stroke(); }
  c.fillStyle = p.wood; trunk(1); c.fill(); c.fillStyle = `${p.shade}.5)`; trunk(0); c.fill();
  for (const [X, Y, R] of clumps) {
    const g = c.createRadialGradient(X + R * 0.42, Y - R * 0.5, R * 0.1, X, Y, R * 1.12); g.addColorStop(0, p.light); g.addColorStop(0.45, p.mid); g.addColorStop(1, p.dark); c.fillStyle = g;
    const k = 13, edge = Array.from({ length: k }, () => (0.93 + r() * 0.13) * R); c.beginPath(); for (let a = 0; a <= k; a++) { const q = (a / k) * Math.PI * 2, m = ((a - 0.5) / k) * Math.PI * 2, w = edge[a % k]; if (a) c.quadraticCurveTo(X + Math.cos(m) * R * 1.14, Y + Math.sin(m) * R * 1.07, X + Math.cos(q) * w, Y + Math.sin(q) * w * 0.94); else c.moveTo(X + Math.cos(q) * w, Y + Math.sin(q) * w * 0.94); } c.closePath(); c.fill();
    for (let q = 0; q < 34; q++) { const a = r() * 7, d = Math.sqrt(r()) * R * 1.02, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.94, l = (x * 0.62 - y * 0.78) / R + (r() - 0.5) * 0.5; c.fillStyle = l > 0.62 ? p.rim : l > 0.1 ? p.light : l > -0.45 ? p.mid : p.dark; c.globalAlpha = l > 0.62 ? 0.75 : 0.5; c.beginPath(); c.ellipse(X + x, Y + y, 0.021 * h, 0.0125 * h, a + 1.3, 0, 7); c.fill(); } c.globalAlpha = 1;
  }
}

const SIZES = [96, 220, 520], kept = new Map<string, HTMLCanvasElement>();
/** The picture of a tree in one of three sizes. Smaller ones are made from the bigger one, and shapes from the dark one. */
function picture(kind: Tree["kind"], look: number, tone: Tone, size: number): HTMLCanvasElement {
  const id = `${kind}${look}${tone}${size}`, had = kept.get(id); if (had) return had;
  const S = SIZES[size], q = document.createElement("canvas"), c = q.getContext("2d")!, flat = FLAT[tone], big = tone === "night" ? 1 : 2; q.width = Math.round(S * 0.9); q.height = Math.round(S * 1.06); kept.set(id, q);
  if (flat) { c.drawImage(picture(kind, look, "night", Math.min(1, size)), 0, 0, q.width, q.height); c.globalCompositeOperation = "source-in"; c.fillStyle = flat; c.fillRect(0, 0, q.width, q.height); }
  else if (size < big) c.drawImage(picture(kind, look, tone, size + 1), 0, 0, q.width, q.height);
  else { c.translate(S * 0.45, S * 1.02); (kind === "pine" ? pine : round)(c, S * 0.98, look, PAINT[tone as keyof typeof PAINT]); }
  return q;
}
/** Draws a tree with its foot at x,y. sway leans the top. flip turns it round when the moon is on the left. */
export function stand(c: CanvasRenderingContext2D, dpr: number, kind: Tree["kind"], look: number, tone: Tone, x: number, y: number, h: number, sway = 0, alpha = 1, flip = false) {
  if (h < 1 || alpha < 0.01) return; const px = h * dpr, size = Math.min(tone === "night" || FLAT[tone] ? 1 : 2, px > 230 ? 2 : px > 90 ? 1 : 0), q = picture(kind, look, tone, size), S = SIZES[size], k = h / (S * 0.98), was = c.globalAlpha;
  c.save(); c.globalAlpha = was * alpha; c.transform(flip ? -k : k, 0, -sway * k, k, x, y); c.drawImage(q, -S * 0.45, -S * 1.02, S * 0.9, S * 1.06); c.restore();
}
/** Draws the big pictures ahead of time, one in every quiet moment, so the forest opens without a hiccup. */
export function plant(trees: Tree[]) {
  const todo = [...new Set(trees.slice(0, 70).flatMap(t => [`${t.kind} ${t.look} fresh`, `${t.kind} ${t.look} ${t.tone}`]))]; let on = true;
  const next = () => { const x = on && todo.shift(); if (!x) return; const [kind, look, tone] = x.split(" "); picture(kind as Tree["kind"], Number(look), tone as Tone, 2); later(next); }, later = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 60));
  later(next); return () => { on = false; };
}
