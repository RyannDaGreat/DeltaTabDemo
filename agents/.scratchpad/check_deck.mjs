// Parses the deck and every slide's dtab; prints JSON errors so error slides can be confirmed intentional.
import fs from "fs";
import { parseDeck } from "../../src/deck.js";
import { parseResult } from "../../src/parse.js";
import { sceneFromData } from "../../src/scene/state.js";
const slides = parseDeck(fs.readFileSync(new URL("../../src/deck.dtab", import.meta.url), "utf8"));
slides.forEach((s, i) => {
  const r = parseResult(s.dtab);
  const scene = r.data ? sceneFromData(r.data) : null;
  const info = r.error ? "ERROR " + r.error : (s.settings.lsplit < 1 ? `scene cubes=${scene.cubes.length} errs=${JSON.stringify(scene.errors)}` : "");
  console.log(String(i + 1).padStart(2), s.settings.anim.padEnd(4), s.title.padEnd(30), info);
});
// Settings are deltas: a slide should set only what changes. Flag settings equal to the value already in effect.
slides.forEach((s, i) => {
  if (!i) return;
  const same = s.sets.filter((k) => s.settings[k] === slides[i - 1].settings[k]);
  if (same.length) console.log(`REDUNDANT slide ${i + 1} (${s.title}): ${same.join(", ")}`);
});
