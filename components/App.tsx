"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PREVIEW } from "@/lib/ask";
import { dayDiff, dayKey, addDays } from "@/lib/dates";
import { Firefly } from "@/lib/firefly";
import { loadWords, makeT, webCode, type Dict } from "@/lib/i18n";
import en from "@/lib/i18n/en.json";
import { LANGS, lang } from "@/lib/langs";
import { USUAL, makeDay } from "@/lib/plan";
import { samplePerson } from "@/lib/sample";
import { Scene } from "@/lib/scene";
import { fresh, nextPlanned, roll, whereAmI, type State, type Today } from "@/lib/state";
import { line, play } from "@/lib/voice";
import { Court } from "./Court";
import { Forest } from "./Forest";
import { Talk } from "./Talk";
import { Finish, Trail } from "./Trail";
import { Walk } from "./Walk";
import { Welcome } from "./Welcome";
import { AppContext, type App as Context, type Screen } from "./ui";

const KEY = "ek-aur-2";
export const newTrail = (s: State, today: string): Today => ({ ...makeDay({ place: s.place, minutes: USUAL[s.place], log: s.log, today }), date: today });
/** A new day starts here: yesterday is written down, and today's trail is made. */
const open = (s: State, today: string): State => { const r = roll(s, today); return r.began && whereAmI(r, today) === "trail" && r.day?.date !== today ? { ...r, day: newTrail(r, today) } : r; };
/** The preview page is there to show the app, so it keeps nothing and every visit starts at the very beginning. */
const load = (): State => { if (PREVIEW) return fresh(); try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (x?.v === 2) return { ...fresh(), ...x }; } catch { /* nothing saved, or not readable */ } return fresh(); };
const save = (s: State) => { if (PREVIEW) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...s, cases: s.cases.map(c => ({ ...c, audio: undefined })) })); } catch { /* private window */ } } };
const guess = () => { for (const l of navigator.languages ?? []) { const two = l.toLowerCase().split("-")[0], hit = LANGS.find(x => x.code.split("-")[0] === (two === "or" ? "od" : two)); if (hit) return hit.code; } return "en-IN"; };

export default function App() {
  const woods = useRef<HTMLCanvasElement>(null), air = useRef<HTMLCanvasElement>(null), [gear, setGear] = useState<{ scene: Scene; fly: Firefly } | null>(null);
  const [mine, setMine] = useState<State | null>(null), [demo, setDemo] = useState<State | null>(null), [skip, setSkip] = useState(0), [clock, setClock] = useState(dayKey);
  const [view, setView] = useState<Screen>("trail"), [talking, setTalking] = useState(false), [words, setWords] = useState<{ code: string; dict: Dict }>({ code: "en-IN", dict: en });
  const s = demo ?? mine, today = demo ? addDays(clock, skip) : clock, setS = demo ? setDemo : setMine, wanted = s ? s.lang ?? guess() : null, L = lang(words.code);

  useEffect(() => {
    const scene = new Scene(woods.current!), fly = new Firefly(air.current!), size = () => { scene.size(); fly.fit(); }, again = () => setClock(dayKey());
    scene.set({ lift: 0.1 }); setGear({ scene, fly }); setMine(load()); addEventListener("resize", size); document.addEventListener("visibilitychange", again);
    return () => { scene.end(); fly.end(); removeEventListener("resize", size); document.removeEventListener("visibilitychange", again); };
  }, []);
  useEffect(() => { if (mine && !demo) save(mine); }, [mine, demo]);
  useEffect(() => { setS(o => (o ? open(o, today) : o)); }, [setS, today, s?.day, s?.cases]);
  useEffect(() => { if (!wanted) return; let on = true; void loadWords(wanted).then(dict => { if (on) setWords({ code: wanted, dict }); }); return () => { on = false; }; }, [wanted]);
  useEffect(() => { document.documentElement.lang = webCode(L.code); document.documentElement.dir = L.rtl ? "rtl" : "ltr"; if (gear) gear.scene.moon = L.rtl ? -1 : 1; }, [L, gear]); // the words start on the other side, so the moon moves over

  const t = useMemo(() => makeT(words.dict, words.code), [words]), up = useCallback((f: (s: State) => State) => setS(o => (o ? f(o) : o)), [setS]);
  const go = useCallback((to: Screen) => { setTalking(false); setView(to); }, []), say = useCallback((key: string, rate?: number) => play(line(L, key), rate), [L]);
  const washed = !!s?.began && whereAmI(s, today) === "washed", started = !!s?.began, screen: Screen = view === "trail" && washed ? "court" : view;
  useEffect(() => { if (screen !== view) setView(screen); }, [screen, view]); // the hearing stays open until it is over

  const show = useCallback(() => { setDemo(open(samplePerson(L.code, clock, { rain: t("old_rain"), veg: t("fact_veg") }, line(L, "old_rain")), clock)); setView("trail"); }, [L, clock, t]);
  const ctx = useMemo<Context | null>(() => gear && s && { ...gear, s, up, today, t, L, go, say, talk: () => setTalking(true), ...(demo ? { sample: {
    miss: () => { gear.scene.start = 0; setSkip(dayDiff(clock, nextPlanned(demo.days, today))); setDemo({ ...demo, day: null }); setView("trail"); },
    leave: () => { gear.scene.start = 0; if (PREVIEW) setMine({ ...fresh(), lang: demo.lang }); setDemo(null); setSkip(0); setView("trail"); } } } : PREVIEW && started ? { sample: { show: () => { gear.scene.start = 0; show(); } } } : {}) }, [gear, s, up, today, t, L, go, say, demo, clock, show, started]);
  return <div className="app">
    <canvas ref={woods} className="woods" aria-hidden="true" />
    {ctx && s && <AppContext.Provider value={ctx}>
      <main key={demo ? "demo" : "mine"}>{!started ? <Welcome onSample={show} />
        : screen === "walk" ? <Walk /> : screen === "finish" ? <Finish /> : screen === "court" ? <Court /> : screen === "forest" ? <Forest /> : <Trail />}</main>
      {talking && <Talk onClose={() => setTalking(false)} onCourt={() => go("court")} />}
    </AppContext.Provider>}
    <canvas ref={air} className="air" aria-hidden="true" />
  </div>;
}
