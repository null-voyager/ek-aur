import test from "node:test"; import assert from "node:assert/strict";
// A page that isn't there: only what the woods ask for. Nothing is drawn.
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), devicePixelRatio: 1, cancelAnimationFrame() {}, requestAnimationFrame: () => 1 });
const { Scene } = await import("../lib/scene.ts"), woods = (width: number, height: number) => new Scene({ getContext: () => ({}), getBoundingClientRect: () => ({ width, height }) } as unknown as HTMLCanvasElement);
const LIFTS = [0, -0.06, -0.12], PHONES = [[320, 568], [360, 640], [390, 844], [820, 1180]] as const;

test("the last stop in sight stays below the words above the trail, however tall they are", () => {
  for (const [W, H] of PHONES) for (const lift of LIFTS) for (const n of [1, 3, 5, 7]) for (let words = 40; words < H * 0.28; words += 8) {
    const s = woods(W, H); s.set({ lift, zoom: s.clear(words, n, lift) }); const p = s.place(Math.min(5, n)), top = p.y - 46 * p.s; // from the sixth on they are out of sight
    assert.ok(top > words, `${W} x ${H}, lift ${lift}, stop ${n}: its top is at ${top.toFixed()}, the words end at ${words}`);
  }
});
test("a trail that has enough room keeps its size", () => { const s = woods(390, 844); for (const lift of LIFTS) assert.equal(s.clear(150, 5, lift), 1); assert.equal(woods(360, 640).clear(120, 5), 1); });
test("on its side the phone has the words beside the trail, so nothing shrinks", () => { assert.equal(woods(740, 340).clear(200, 5), 1); });
test("the stop in front of you stays clear of the button under it, and a phone with enough room keeps its picture", () => {
  for (const [W, H] of [[320, 568], [1280, 550], [1280, 500], [360, 640], [390, 844]]) { // the button begins 104 from the bottom
    const s = woods(W, H), top = H - 104; s.set({ lift: s.above(top, 14) }); const p = s.place(0), end = p.y + 46 * p.s; assert.ok(end <= top - 8, `${W} x ${H}: the stop ends at ${end.toFixed()}, the button begins at ${top}`);
  }
  assert.equal(woods(360, 640).above(536, 14), 0); assert.equal(woods(390, 844).above(740, 14), 0);
});
test("the moon at the top is whole on every screen, and clear of the heading below it", () => {
  for (const [W, H] of [[320, 568], [360, 800], [390, 844], [430, 932], [820, 1180], [1280, 800], [1920, 1080], [844, 390]]) { const s = woods(W, H), y = s.moonHigh() * H, r = s.moonSize; assert.ok(y - r >= 2 && y + r <= 62, `${W} x ${H}: from ${(y - r).toFixed(1)} to ${(y + r).toFixed(1)}`); }
});
