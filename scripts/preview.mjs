// The app as plain files that need no server and no key: npm run preview, then open .preview through any web server.
// Voices and rules are real. The microphone and Sarvam need the real app, so here they answer with samples.
import { build } from "esbuild";
import fs from "node:fs";

const out = ".preview";
fs.rmSync(out, { recursive: true, force: true });
await build({
  entryPoints: { app: "scripts/preview.tsx" }, outdir: out, bundle: true, splitting: true, format: "esm", minify: true, jsx: "automatic", target: ["es2022", "safari16", "chrome108"],
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_PREVIEW": '"1"' }, loader: { ".woff2": "file" }, assetNames: "fonts/[name]", chunkNames: "words/[name]", legalComments: "none", logLevel: "warning",
});
fs.cpSync("public/voice", `${out}/voice`, { recursive: true });
fs.writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<title>Ek Aur, try the app</title>
<meta name="claude:search" content="A tappable preview of Ek Aur, a gym app with a small firefly called Jugnu as your buddy. Pick one of 23 languages, follow today's workout as a trail through the woods, count sets by voice, talk about food and tired muscles, and defend a missed day in Adalat, a small court that protects your streak. Dark green night scenery.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#262e33">
<link rel="stylesheet" href="app.css">
<style>
  .tip { position: fixed; z-index: 20; top: max(14px, env(safe-area-inset-top)); left: 16px; right: 16px; margin: auto; width: fit-content; max-width: 440px; padding: 12px 18px; border-radius: 22px; background: #e6dcc3; color: #2d353b; font: 600 15px/1.4 "Figtree", system-ui, sans-serif; box-shadow: 0 10px 40px rgba(20, 26, 28, .5); opacity: 0; transform: translateY(-14px); transition: opacity .3s, transform .5s cubic-bezier(.16, 1, .3, 1); pointer-events: none; }
  .tip.on { opacity: 1; transform: none; }
</style>
</head>
<body>
<div id="root"></div>
<p class="tip" id="tip" role="status" lang="en" dir="ltr"></p>
<script type="module" src="app.js"></script>
<script>
  // this page can't use the microphone or Sarvam, and nobody should wonder why the answer doesn't fit
  const told = new Set(), tip = document.getElementById("tip");
  const tell = words => { if (told.has(words)) return; told.add(words); tip.textContent = words; tip.classList.add("on"); setTimeout(() => tip.classList.remove("on"), 5200); };
  document.addEventListener("click", e => { if (e.target.closest(".mic")) tell("This preview can't hear you, so it plays a sample. The real app listens."); }, true);
  document.addEventListener("submit", () => tell("This preview answers with samples. The real app understands what you write."), true);
</script>
</body>
</html>
`);
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()), size = files.reduce((n, f) => n + fs.statSync(`${f.parentPath}/${f.name}`).size, 0);
console.log(`${out}: ${files.length} files, ${(size / 1e6).toFixed(1)} MB. App: ${Math.round(fs.statSync(`${out}/app.js`).size / 1024)} KB`);
