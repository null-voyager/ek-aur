/** Some phones can keep the app on the home screen. We don't push it, the offer waits in the settings. */
type Offer = Event & { prompt: () => Promise<unknown> };
let offer: Offer | null = null; const told = new Set<() => void>(), tell = (o: Offer | null) => { offer = o; told.forEach(f => f()); };
if (typeof window !== "undefined") { addEventListener("beforeinstallprompt", e => { e.preventDefault(); tell(e as Offer); }); addEventListener("appinstalled", () => tell(null)); }
export const watchInstall = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
export const canInstall = () => !!offer;
export const install = () => { const o = offer; tell(null); void o?.prompt().catch(() => {}); };
