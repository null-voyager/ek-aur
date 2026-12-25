"use client";
import "./fonts.css";
import "./globals.css";
import { Lost } from "@/components/Lost";

/** Takes the place of the whole page, so it brings its own. */
export default function BrokenApp({ retry }: { error: unknown; retry: () => void }) { return <html lang="en-IN"><body><title>Ek Aur</title><Lost line="broken" again={retry} /></body></html>; }
