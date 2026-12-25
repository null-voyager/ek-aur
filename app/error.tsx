"use client";
import { Lost } from "@/components/Lost";

/** Something in the app broke. What you've done is saved on the phone, so trying again is safe. */
export default function Broken({ retry }: { error: unknown; retry: () => void }) { return <Lost line="broken" again={retry} />; }
