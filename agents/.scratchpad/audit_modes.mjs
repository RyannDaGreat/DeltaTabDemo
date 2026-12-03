// Lists every forward transition: requested anim, effective mode, and why. Flags explicit `anim move` that the automatic rule now covers.
import fs from "fs"; import { parseDeck } from "../../src/deck.js"; import { effectiveMode, onlyMoves } from "../../src/textanim/steps.js";
const s = parseDeck(fs.readFileSync(new URL("../../src/deck.dtab", import.meta.url), "utf8"));
s.forEach((x, i) => {
  if (!i || x.part !== s[i - 1].part || x.dtab === s[i - 1].dtab) return;
  const eff = effectiveMode(x.settings.anim, s[i - 1].dtab, x.dtab);
  const flag = x.sets.includes("anim") && x.settings.anim === "move" && onlyMoves(s[i - 1].dtab, x.dtab) ? "  (explicit move now automatic)" : "";
  console.log(String(i).padStart(2), "->", String(i + 1).padEnd(3), x.settings.anim.padEnd(6), eff.padEnd(7), x.title + flag);
});
