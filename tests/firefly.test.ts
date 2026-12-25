import test from "node:test"; import assert from "node:assert/strict";
// A page that isn't there: only what Jugnu asks for.
const pen = new Proxy({}, { get: (_, k) => (k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true }); let next: (now: number) => void = () => {};
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), devicePixelRatio: 1, innerWidth: 390, innerHeight: 844, document: { hidden: false }, cancelAnimationFrame() {}, requestAnimationFrame: (f: (now: number) => void) => { next = f; return 1; } });
const { Firefly } = await import("../lib/firefly.ts"), light = () => { let now = 0; const f = new Firefly({ getContext: () => pen } as unknown as HTMLCanvasElement); return { f, wait: (ms: number) => { for (const end = now + ms; now < end; ) next((now += 16)); } }; };
const near = (f: { x: number; y: number }, x: number, y: number) => Math.hypot(f.x - x, f.y - y) < 14;

test("Jugnu flies to the newest spot, and back when it is gone", () => {
  const { f, wait } = light(); f.sit(() => ({ x: 100, y: 100 })); wait(3000); assert.ok(near(f, 100, 100)); const off = f.sit(() => ({ x: 300, y: 500 })); wait(3000); assert.ok(near(f, 300, 500)); off(); wait(3000); assert.ok(near(f, 100, 100));
});
test("while a sheet is open, the screen under it can't call Jugnu away", () => {
  const { f, wait } = light(), old = f.sit(() => ({ x: 100, y: 100 })), close = f.sit(() => ({ x: 200, y: 260 }), { top: true }); old(); f.sit(() => ({ x: 60, y: 700 })); wait(3000); assert.ok(near(f, 200, 260), `${f.x}, ${f.y}`);
  const inner = f.sit(() => ({ x: 250, y: 300 }), { top: true }); wait(3000); assert.ok(near(f, 250, 300), "a newer seat in the sheet"); inner(); wait(3000); assert.ok(near(f, 200, 260)); close(); wait(3000); assert.ok(near(f, 60, 700), "closed, so the screen has it again");
});
test("a spot that isn't there yet is skipped", () => { const { f, wait } = light(); f.sit(() => ({ x: 100, y: 100 })); f.sit(() => null, { top: true }); wait(3000); assert.ok(near(f, 100, 100)); });
