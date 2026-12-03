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
  console.log(String(i + 1).padStart(2), s.part === "appendix" ? "A" + s.number : "", s.settings.anim.padEnd(4), s.title.padEnd(30), info);
});
// Settings are deltas: a slide should set only what changes. Flag settings equal to the value already in effect.
slides.forEach((s, i) => {
  if (!i || s.part !== slides[i - 1].part) return;
  const same = s.sets.filter((k) => s.settings[k] === slides[i - 1].settings[k]);
  if (same.length) console.log(`REDUNDANT slide ${i + 1} (${s.title}): ${same.join(", ")}`);
});
// Width check at a 1920x1080 screen: does each slide's dtab fit its pane at its zoom? (Commit Mono is 0.6 em wide.)
import { textExtent } from "../../src/textanim/fit.js";
const SCREEN_W = 1920, CODE_PX = 20, CHAR_EM = 0.6, PAD_PX = 56 + 24;
slides.forEach((s, i) => {
  const need = textExtent(s.dtab, 4).cols * CODE_PX * CHAR_EM * s.settings.zoom + PAD_PX;
  const have = SCREEN_W * s.settings.split;
  if (need > have && !s.source) console.log(`TOO WIDE slide ${i + 1} (${s.title}): needs ${Math.round(need)}px, pane ${Math.round(have)}px`);
});
import { previewText } from "../../src/preview.js";
const COMPACT_JSON_WIDTH = 48; // same value as in Slideshow.svelte
let lastData = {}, lastText = "";
slides.forEach((s, i) => {
  const r = parseResult(s.dtab);
  if (!r.error) { lastData = r.data; lastText = s.dtab; }
  const json = previewText(s.settings.preview, lastText, lastData, s.settings.json === "compact" ? COMPACT_JSON_WIDTH : 0, s.settings.scalars === "native");
  const need = textExtent(json, 4).cols * CODE_PX * CHAR_EM * s.settings.jsonzoom + PAD_PX;
  const have = SCREEN_W * (1 - s.settings.split);
  if (have > 0 && need > have && !s.source) console.log(`JSON TOO WIDE slide ${i + 1} (${s.title}): needs ${Math.round(need)}px, pane ${Math.round(have)}px`);
});
// Height check: does the dtab fit its pane without scrolling? (title 72px and note 40px from styles.css)
const MAIN_H = 1080 - 72 - 40, LINE_EM = 1.5, PAD_V_PX = 64 + 40;
slides.forEach((s, i) => {
  const need = textExtent(s.dtab, 4).lines * CODE_PX * LINE_EM * s.settings.zoom + PAD_V_PX;
  const have = MAIN_H * s.settings.lsplit;
  if (need > have && !s.source) console.log(`TOO TALL slide ${i + 1} (${s.title}): needs ${Math.round(need)}px, pane ${Math.round(have)}px`);
});
// JSON height check: does the JSON fit its full-height pane without scrolling? (Same JSON as the width check.)
lastData = {}; lastText = "";
slides.forEach((s, i) => {
  const r = parseResult(s.dtab);
  if (!r.error) { lastData = r.data; lastText = s.dtab; }
  const json = previewText(s.settings.preview, lastText, lastData, s.settings.json === "compact" ? COMPACT_JSON_WIDTH : 0, s.settings.scalars === "native");
  const need = textExtent(json, 4).lines * CODE_PX * LINE_EM * s.settings.jsonzoom + PAD_V_PX;
  if (need > MAIN_H && !s.source) console.log(`JSON TOO TALL slide ${i + 1} (${s.title}): needs ${Math.round(need)}px, pane ${MAIN_H}px`);
});
