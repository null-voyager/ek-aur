/** Splits text into lines that fit a width, ending with … when it runs past maxLines. */
export function wrap(measure: (s: string) => number, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = []; let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (cur && measure(`${cur} ${word}`) > width) { lines.push(cur); cur = ""; }
    cur = cur ? `${cur} ${word}` : word;
    while (measure(cur) > width) {
      const chars = [...cur]; let n = chars.length - 1;
      while (n > 1 && measure(chars.slice(0, n).join("")) > width) n--;
      lines.push(chars.slice(0, n).join("")); cur = chars.slice(n).join("");
    }
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines); let last = [...kept[maxLines - 1]];
  while (last.length && measure(`${last.join("")}…`) > width) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.join("")}…`;
  return kept;
}
