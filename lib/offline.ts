import { PREVIEW } from "./ask";
import type { Language } from "./langs";
import { line } from "./voice";

/** What the coach says during a workout. Talking needs the internet anyway. */
const COACH = [...Array.from({ length: 20 }, (_, i) => `n${i + 1}`), "n30", "n40", "n50", "n60", "v_go", "v_set", "v_last", "v_rest", "v_one_more", "v_done"];
/** Lets the app open without internet. The worker in public/sw.js keeps what this page has loaded, and the coach's voice if it is one of our own files. */
export async function keepOnPhone(l: Language) {
  if (process.env.NODE_ENV !== "production" || PREVIEW || !("serviceWorker" in navigator)) return;
  const thrifty = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData, voice = thrifty ? [] : COACH.map(k => line(l, k)).filter(x => x?.startsWith("/voice/"));
  try { await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }); const w = await navigator.serviceWorker.ready; w.active?.postMessage({ keep: [...performance.getEntriesByType("resource").map(x => x.name), ...voice] }); } catch { /* then the app simply needs the internet to open */ }
}
