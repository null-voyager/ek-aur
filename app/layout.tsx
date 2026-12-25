import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";

export const metadata: Metadata = { title: "Ek Aur", description: "A gym buddy that speaks your language and stands up for your streak. One more rep when you can, one more chance when you can't." };
export const viewport: Viewport = { themeColor: "#262e33", width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content" }; // the keyboard pushes the page up instead of covering it
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" suppressHydrationWarning><body>{children}</body></html>;
}
