"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PREVIEW } from "@/lib/ask";
import { dayDiff, dayKey, addDays } from "@/lib/dates";
import { Firefly } from "@/lib/firefly";
import { treesOf } from "@/lib/grove";
import { loadWords, makeT, webCode, type Dict } from "@/lib/i18n";
import en from "@/lib/i18n/en.json";
import { LANGS, lang } from "@/lib/langs";
import { samplePerson } from "@/lib/sample";
import { keepOnPhone } from "@/lib/offline";
import { Scene } from "@/lib/scene";
import { fresh, nextPlanned, openDay, sane, whereAmI, type State } from "@/lib/state";
import { plant } from "@/lib/trees";
import "@/lib/install"; // so an early offer from the browser isn't missed
import { line, play, setQuiet } from "@/lib/voice";
import { Court } from "./Court";
import { Forest } from "./Forest";
import { Cases, Settings } from "./Settings";
import { Talk } from "./Talk";
import { Finish, Trail } from "./Trail";
import { Walk } from "./Walk";
import { Welcome } from "./Welcome";
import { AppContext, useBack, useOneTap, type App as Context, type Screen } from "./ui";

/** Your data lives in this browser only. "seen" is what we last read or wrote, so we notice when another tab was busy. */
const KEY = "ek-aur-2"; let seen: string | null = null;
/** The preview page is there to show the app, so it keeps nothing and every visit starts at the very beginning. */
const load = (): State => { if (PREVIEW) return fresh(); try { seen = localStorage.getItem(KEY); return sane(JSON.parse(seen ?? "null")); } catch { return fresh(); } };
const save = (s: State) => {
  if (PREVIEW) return; const light = { ...s, cases: s.cases.map(({ audio: _, ...c }) => c) };
  for (const x of [s, light]) try { const text = JSON.stringify(x); localStorage.setItem(KEY, text); seen = text; return; } catch { /* the phone is full: once more without the recordings */ }
};
const busyElsewhere = () => { try { const x = PREVIEW ? null : localStorage.getItem(KEY); return x !== null && x !== seen; } catch { return false; } };
/** On these screens the day doesn't change under your feet, even at three in the morning. */
const BUSY = new Set<Screen>(["walk", "finish", "court"]);
const guess = () => { for (const l of navigator.languages ?? []) { const two = l.toLowerCase().split("-")[0], hit = LANGS.find(x => x.code.split("-")[0] === (two === "or" ? "od" : two)); if (hit) return hit.code; } return "en-IN"; };

export default function App() {
  const floor = useRef<HTMLElement>(null), woods = useRef<HTMLCanvasElement>(null), air = useRef<HTMLCanvasElement>(null), [gear, setGear] = useState<{ scene: Scene; fly: Firefly } | null>(null);
  const [mine, setMine] = useState<State | null>(null), [demo, setDemo] = useState<State | null>(null), [skip, setSkip] = useState(0), [clock, setClock] = useState(dayKey);
  const [view, setView] = useState<Screen>("trail"), [talking, setTalking] = useState(false), [wide, setWide] = useState(0), [words, setWords] = useState<{ code: string; dict: Dict }>({ code: "en-IN", dict: en });
  // The day is opened right here, before anything is drawn, so no screen ever sees yesterday's workout as a missed one.
  const kept = demo ?? mine, today = demo ? addDays(clock, skip) : clock, s = useMemo(() => kept && openDay(kept, today), [kept, today]), setS = demo ? setDemo : setMine, wanted = s ? s.lang ?? guess() : null, L = lang(words.code);
  const started = !!s?.began, washed = started && whereAmI(s, today) === "washed", screen: Screen = view === "trail" && washed ? "court" : view, now = useRef(screen);
  useEffect(() => { now.current = screen; if (screen !== view) setView(screen); }, [screen, view]); // the hearing stays open until it is over

  // a new screen gets the keyboard and the screen reader, like a new page would
  const was = useRef(screen); useEffect(() => { if (was.current !== screen) floor.current?.focus({ preventScroll: true }); was.current = screen; }, [screen]);

  useEffect(() => {
    const scene = new Scene(woods.current!), fly = new Firefly(air.current!), size = () => { scene.size(); fly.fit(); setWide(scene.low ? -innerWidth : innerWidth); };
    // back from another app or tab: is there something new, and is it still today?
    const look = () => { if (document.hidden) return; if (busyElsewhere()) setMine(load()); if (!BUSY.has(now.current)) setClock(dayKey()); }, other = (e: StorageEvent) => { if (e.key === KEY) look(); }, every = setInterval(look, 30000);
    scene.set({ lift: 0.1 }); setGear({ scene, fly }); setMine(openDay(load(), dayKey())); addEventListener("resize", size); addEventListener("storage", other); addEventListener("pageshow", look); document.addEventListener("visibilitychange", look);
    return () => { scene.end(); fly.end(); clearInterval(every); removeEventListener("resize", size); removeEventListener("storage", other); removeEventListener("pageshow", look); document.removeEventListener("visibilitychange", look); };
  }, []);
  useEffect(() => { if (mine && !demo) save(mine); }, [mine, demo]);
  useEffect(() => { setS(o => (o ? openDay(o, today) : o)); }, [setS, today]);
  useEffect(() => { setQuiet(!!s?.quiet); }, [s?.quiet]);
  const log = s?.log; useMemo(() => { if (gear) gear.scene.mine = treesOf(log ?? []); }, [gear, log]);
  useEffect(() => { if (!gear || !log?.length) return; let stop = () => {}; const id = setTimeout(() => { stop = plant(treesOf(log)); }, 1500); return () => { clearTimeout(id); stop(); }; }, [gear, log]);
  // without internet a new language can't be fetched, so the old one stays until there is signal again
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!wanted) return; let on = true, id: ReturnType<typeof setTimeout> | undefined; const again = () => setTries(n => n + 1);
    void loadWords(wanted).then(dict => { if (!on) return; if (dict !== en || wanted === "en-IN") return setWords({ code: wanted, dict }); addEventListener("online", again); id = setTimeout(again, 15000); });
    return () => { on = false; clearTimeout(id); removeEventListener("online", again); };
  }, [wanted, tries]);
  useEffect(() => { const id = setTimeout(() => void keepOnPhone(L), 3000); return () => clearTimeout(id); }, [L]);
  // before anything is drawn, so no frame ever shows Urdu from left to right
  useLayoutEffect(() => { document.documentElement.lang = webCode(L.code); document.documentElement.dir = L.rtl ? "rtl" : "ltr"; if (gear) { gear.scene.moon = L.rtl ? -1 : 1; gear.scene.size(); } }, [L, gear]); // the words start on the other side, so the moon moves over

  const t = useMemo(() => makeT(words.dict, words.code), [words]), up = useCallback((f: (s: State) => State) => setS(o => (o ? openDay(f(openDay(o, today)), today) : o)), [setS, today]);
  const go = useCallback((to: Screen) => { setTalking(false); setView(to); if (!BUSY.has(to)) setClock(dayKey()); }, []), say = useCallback((key: string, rate?: number) => play(line(L, key), rate), [L]);
  useOneTap(floor); useBack(() => go(screen === "cases" ? "settings" : "trail"), started && screen !== "trail" && !washed);

  const show = useCallback(() => { setDemo(openDay(samplePerson(L.code, clock, { rain: t("old_rain"), veg: t("fact_veg") }, line(L, "old_rain")), clock)); setView("trail"); }, [L, clock, t]);
  const ctx = useMemo<Context | null>(() => gear && s && { ...gear, wide, s, up, today, t, L, go, say, talking, talk: () => setTalking(true), ...(demo ? { sample: {
    miss: () => { gear.scene.start = 0; setSkip(dayDiff(clock, nextPlanned(demo.days, today))); setDemo({ ...demo, day: null }); setView("trail"); },
    leave: () => { gear.scene.start = 0; setMine(o => o && { ...(PREVIEW ? fresh() : o), lang: demo.lang }); setDemo(null); setSkip(0); setView("trail"); } } } : PREVIEW && started ? { sample: { show: () => { gear.scene.start = 0; show(); } } } : {}) }, [gear, wide, s, up, today, t, L, go, say, talking, demo, clock, show, started]);
  return <div className="app">
    <canvas ref={woods} className="woods" aria-hidden="true" />
    {ctx && s && <AppContext.Provider value={ctx}>
      <main key={demo ? "demo" : "mine"} ref={floor} tabIndex={-1}>{!started ? <Welcome onSample={show} />
        : screen === "walk" ? <Walk /> : screen === "finish" ? <Finish /> : screen === "court" ? <Court /> : screen === "forest" ? <Forest /> : screen === "settings" ? <Settings /> : screen === "cases" ? <Cases /> : <Trail />}</main>
      {talking && <Talk onClose={() => setTalking(false)} onCourt={() => go("court")} />}
    </AppContext.Provider>}
    <canvas ref={air} className="air" aria-hidden="true" />
  </div>;
}
