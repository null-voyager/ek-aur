/** Days are plain "2026-12-25" strings in the person's own time zone. A day ends at three in the morning, because that's when people go to bed. */
export const dayKey = (now = new Date()) => { const d = new Date(now); d.setHours(d.getHours() - 3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const num = (k: string) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
export const dayDiff = (a: string, b: string) => num(b) - num(a);
export const addDays = (k: string, n: number) => new Date((num(k) + n) * 864e5).toISOString().slice(0, 10);
/** 0 is Sunday. */
export const weekday = (k: string) => new Date(num(k) * 864e5).getUTCDay();
export const toDate = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
