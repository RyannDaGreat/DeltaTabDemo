// Compares editSteps from HEAD with the working copy on every deck transition, both directions.
import fs from "fs"; import { parseDeck } from "../../src/deck.js";
import { editSteps as now } from "../../src/textanim/steps.js"; import { editSteps as old } from "./steps_old.js";
const s = parseDeck(fs.readFileSync(new URL("../../src/deck.dtab", import.meta.url), "utf8"));
let same = 0, diff = 0;
for (let i = 1; i < s.length; i++) for (const [x, y] of [[s[i - 1].dtab, s[i].dtab], [s[i].dtab, s[i - 1].dtab]]) {
  if (JSON.stringify(now(x, y, true)) === JSON.stringify(old(x, y, true))) same++; else { diff++; console.log("DIFF at", i); }
}
console.log({ same, diff });
