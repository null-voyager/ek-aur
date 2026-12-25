import type { Metadata, Viewport } from "next";
import { Baloo_2 } from "next/font/google";
import "./globals.css";
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], variable: "--font", display: "swap" });
export const metadata: Metadata = { title: "Ek Aur: 5 minute gym lessons", description: "One more rep. One more day. Bite-sized workouts with a coach who listens to your excuses in your own language." };
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="hi-Latn" className={baloo.variable}><body>{children}</body></html>;
}
