import type { Lang } from "./state";
let cur: HTMLAudioElement | null = null;
/** Plays a clip recorded once by scripts/voices.mjs, so lessons make no paid calls. */
export function say(key: string, lang: Lang) { playSrc(`/voice/${lang}/${key}.mp3`); }
export function playSrc(src: string) {
  cur?.pause(); cur = new Audio(src); cur.play().catch(() => {});
  return cur;
}
