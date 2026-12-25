export type Mood = "happy" | "stern" | "care";
export function Gullu({ mood = "happy" }: { mood?: Mood }) {
  return <svg viewBox="0 0 160 150" role="img" aria-label="Gullu, the rhino coach">
    <path d="M34 60c-10-16-6-34 4-40 9 6 16 18 16 30zM122 60c10-16 6-34-4-40-9 6-16 18-16 30z" fill="#6c72a8" />
    <path d="M80 26c38 0 56 26 54 58-2 34-22 56-54 56S28 118 26 84c-2-32 16-58 54-58z" fill="#8990c6" />
    <path d="M30 56c14-8 86-8 100 0l1 13c-18-8-84-8-102 0z" fill="#f28a0f" />
    <path d="M80 74c30 0 44 16 44 34 0 20-18 32-44 32s-44-12-44-32c0-18 14-34 44-34z" fill="#aab0de" />
    <path d="M67 96c2-20 7-36 15-46 6 12 10 28 11 46-6 5-20 5-26 0z" fill="#fff3da" stroke="#d9c79b" strokeWidth="2" />
    <g fill="#22203f"><circle cx="50" cy="80" r="6.5" /><circle cx="110" cy="80" r="6.5" /><ellipse cx="60" cy="110" rx="4" ry="5.5" /><ellipse cx="100" cy="110" rx="4" ry="5.5" /></g>
    <g fill="none" stroke="#22203f" strokeWidth="4.5" strokeLinecap="round">
      {mood === "stern" && <path d="M40 68l16 6M120 68l-16 6" />}
      {mood === "care" && <path d="M41 72l13-5M119 72l-13-5" />}
      <path d={mood === "stern" ? "M66 127h28" : mood === "care" ? "M68 124q12 7 24 0" : "M62 121q18 15 36 0"} />
    </g>
  </svg>;
}
const I = ({ d, fill }: { d: string; fill?: string }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={fill ?? "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export const Flame = () => <I fill="#f28a0f" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C10 7 10.500 4 12 2z" />;
export const Heart = () => <I fill="#c62348" d="M12 21C5 15.500 2.500 12 2.500 8.300A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 1.800C21.500 12 19 15.500 12 21z" />;
export const Bolt = () => <I fill="#4b46d6" d="M13.500 2 4 14h6.500L9.500 22 20 9.500h-7z" />;
export const Bell = () => <I d="M3 9v6M6.500 6v12M17.500 6v12M21 9v6M6.500 12h11" />;
export const Tick = () => <I d="M5 13l5 5L19 7" />;
export const Lock = () => <I d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />;
export const Mic = () => <I d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" />;
