// Keeps Ek Aur on the phone, so today's trail also opens in a gym without signal. Only talking needs the internet.
// The page itself comes from the internet when it can. Everything else never changes, so it comes from the phone first.
const BOX = "ek-aur-1", WAIT = 3000;
const lasting = path => path.startsWith("/_next/static/") || path.startsWith("/voice/") || path.startsWith("/icon-") || path === "/api/say";
const parts = html => [...new Set(html.match(/\/_next\/static\/[\w.~/-]+\.(?:js|css|woff2)/g) ?? [])];

/** Fetches a file once and keeps it. An empty answer is never kept. */
async function bring(box, what) { const r = await fetch(what); if (r.status === 200 && r.type === "basic") await box.put(what, r.clone()); return r; }
/** A page is only kept once everything it needs is here too, so whatever opens without internet also works. */
async function keepPage(box, page) {
  await Promise.all(parts(await page.clone().text()).map(async f => { if (!(await box.match(f)) && (await bring(box, f)).status !== 200) throw new Error(f); }));
  await box.put("/", page);
}

async function open(e) {
  const box = await caches.open(BOX), kept = await box.match("/"), home = new URL(e.request.url).pathname === "/";
  const live = fetch(e.request).then(r => { if (home && r.status === 200 && r.type === "basic") e.waitUntil(keepPage(box, r.clone()).catch(() => {})); return r; });
  if (!kept) return live;
  e.waitUntil(live.catch(() => {})); // one bar of signal is worse than none, so after a moment the page on the phone opens
  return (await Promise.race([live.catch(() => null), new Promise(done => setTimeout(done, WAIT))])) ?? kept;
}

/** The page tells which files it uses. The missing ones are fetched, and what no page needs any more goes. */
async function tidy(list) {
  const box = await caches.open(BOX); if (!(await box.match("/"))) { const page = await fetch("/"); if (page.status === 200) await keepPage(box, page); }
  const files = list.map(u => new URL(u, location.origin)).filter(u => u.origin === location.origin && lasting(u.pathname)).map(u => u.pathname + u.search);
  for (const f of files) if (!(await box.match(f))) await bring(box, f).catch(() => {});
  const page = await box.match("/"), used = new Set([...files, ...(page ? parts(await page.text()) : [])]);
  for (const r of await box.keys()) { const path = new URL(r.url).pathname; if (path.startsWith("/_next/static/") && !used.has(path)) await box.delete(r); }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== BOX) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("message", e => { const list = e.data?.keep; if (Array.isArray(list)) e.waitUntil(tidy(list.filter(x => typeof x === "string")).catch(() => {})); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") e.respondWith(open(e));
  else if (lasting(u.pathname)) e.respondWith(caches.open(BOX).then(async box => (await box.match(e.request)) ?? bring(box, e.request)));
});
