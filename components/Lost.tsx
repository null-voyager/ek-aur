"use client";
import { useEffect, useState } from "react";
import { loadWords, makeT, webCode } from "@/lib/i18n";
import en from "@/lib/i18n/en.json";
import { lang } from "@/lib/langs";
import { Icon } from "./ui";

/** For a page that doesn't exist, or when something breaks. It stands on its own legs, because the app may be the thing that broke. */
export function Lost({ line, again }: { line: "lost_page" | "broken"; again?: () => void }) {
  const [t, setT] = useState(() => makeT(en, "en-IN"));
  useEffect(() => {
    let on = true, code = "en-IN"; try { code = lang(JSON.parse(localStorage.getItem("ek-aur-2") ?? "{}").lang ?? "en-IN").code; } catch { /* then it is English */ }
    void loadWords(code).then(d => { if (!on) return; document.documentElement.lang = webCode(code); document.documentElement.dir = lang(code).rtl ? "rtl" : "ltr"; setT(() => makeT(d, code)); }); return () => { on = false; };
  }, []);
  return <main className="lost">
    <span className="glow" aria-hidden="true" />
    <h1>{t(line)}</h1>
    <div className="row">{again && <button className="btn quiet" onClick={again}><Icon n="undo" size={22} />{t("try_again")}</button>}<a className="btn" href="/">{t("to_trail")}</a></div>
  </main>;
}
