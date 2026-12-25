/** The back button of the phone, and Escape on a keyboard, close whatever is open. Only on the trail does back leave the app. */
const open: (() => void)[] = []; let kept = false, ours = false, due = false, ready = false;
const allowed = process.env.NEXT_PUBLIC_PREVIEW !== "1"; // the preview is a page inside another page, and that one owns the back button
/** One extra step in the browser's history is enough: it is there while something is open, and gone when nothing is. */
function settle() {
  if (due || !allowed) return; due = true;
  setTimeout(() => { due = false; try { if (open.length && !kept) { history.pushState(null, ""); kept = true; } else if (!open.length && kept) { kept = false; ours = true; history.back(); } } catch { /* some pages may not touch the history */ } }, 0);
}
function listen() {
  if (ready) return; ready = true;
  addEventListener("popstate", () => { if (ours) { ours = false; settle(); return; } if (!kept) return; kept = false; open.at(-1)?.(); settle(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !e.defaultPrevented && open.length) { e.preventDefault(); open.at(-1)!(); } });
}
/** While something is open, going back calls this. Call the returned function when it is closed. */
export function onBack(close: () => void): () => void {
  listen(); open.push(close); settle();
  return () => { const i = open.lastIndexOf(close); if (i >= 0) open.splice(i, 1); settle(); };
}
