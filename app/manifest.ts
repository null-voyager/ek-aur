import type { MetadataRoute } from "next";

/** Lets people keep the app on their home screen, where it opens without the browser around it. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ek Aur", short_name: "Ek Aur", description: "A gym buddy that speaks your language and stands up for your streak.",
    start_url: "/", display: "standalone", orientation: "portrait", background_color: "#262e33", theme_color: "#262e33",
    icons: [192, 512].flatMap(n => (["any", "maskable"] as const).map(purpose => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose }))),
  };
}
