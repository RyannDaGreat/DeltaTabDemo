// For each erase-and-retype transition: how much text the old and new slide share at the start (kept by a person).
import fs from "fs"; import { parseDeck } from "../../src/deck.js";
import { effectiveMode } from "../../src/textanim/steps.js";
const slides = parseDeck(fs.readFileSync(new URL("../../src/deck.dtab", import.meta.url), "utf8"));
for (let i = 1; i < slides.length; i++) {
  const [a, b] = [slides[i - 1].dtab, slides[i].dtab];
  if (slides[i].part !== slides[i - 1].part || effectiveMode(slides[i].settings.anim, a, b) !== "retype") continue;
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  console.log(String(i).padStart(2), "->", i + 1, JSON.stringify(a.slice(0, n)), `keeps ${n} of ${a.length}`);
}
