import assert from "node:assert/strict";
import { test } from "node:test";

/** A phone's sound engine. It sleeps until a tap allows it to wake up, and then it needs a moment. */
class Engine {
  static one: Engine; static allowed = false; state = "suspended"; started = 0; currentTime = 0; destination = {}; onended: (() => void) | null = null;
  constructor() { Engine.one = this; }
  resume() { return Engine.allowed ? new Promise<void>(ok => setTimeout(() => { this.state = "running"; ok(); }, 60)) : new Promise<void>(() => {}); }
  createAnalyser() { return { fftSize: 0, connect() {}, getByteTimeDomainData() {} }; } createGain() { return { connect() {}, gain: {} }; }
  createMediaStreamSource() { return { connect() {}, disconnect() {} }; } async decodeAudioData() { return { duration: 0.01 }; }
  createBufferSource() { const s = { playbackRate: { value: 1 }, onended: null as null | (() => void), connect() {}, stop() {}, start: () => { this.started++; setTimeout(() => s.onended?.(), 5); } }; return s; }
}
Object.assign(globalThis, { window: { AudioContext: Engine } }); globalThis.fetch = (async () => new Response(new Uint8Array(4))) as typeof fetch;
const { play, record } = await import("../lib/voice.ts");

test("a line that isn't allowed to sound yet is left out, so it can't start late over something else", async () => { assert.equal(await play("/voice/a.mp3"), false); assert.equal(Engine.one.started, 0); });
test("right after the first tap the line waits for the sound engine to wake up", async () => { Engine.allowed = true; assert.equal(await play("/voice/a.mp3"), true); assert.equal(Engine.one.started, 1); });
test("when recording can't start, the microphone is closed again", async () => {
  let open = 1; Object.defineProperty(globalThis, "navigator", { configurable: true, value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => { open--; } }] }) } } });
  Object.assign(globalThis, { MediaRecorder: class { static isTypeSupported() { return true; } constructor() { throw new Error("NotSupportedError"); } } }); await assert.rejects(record()); assert.equal(open, 0);
});
