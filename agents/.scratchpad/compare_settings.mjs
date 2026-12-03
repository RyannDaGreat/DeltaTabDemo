// Every slide except the moved one keeps its settings and text after the move.
import fs from "fs"; import { parseDeck } from "../../src/deck.js";
const NEW = new Set(["How to break dtab", "A JSON habit", "Quotes too", "A comma needs keys on both sides", "Lists and keys do not mix", "A string cannot become a dictionary", "A dictionary cannot become a string", "Not an error: spaces for tabs", "Not an error: a space in a key"]); // slides added since deck_before.dtab
const read = (f) => parseDeck(fs.readFileSync(new URL(f, import.meta.url), "utf8")).filter((s) => !NEW.has(s.title));
const a = read("deck_before.dtab"), b = read("../../src/deck.dtab");
const key = (s) => JSON.stringify([s.title, s.dtab, s.settings, s.section]);
const diffs = a.map((s, i) => [s, b[i]]).filter(([x, y]) => key(x) !== key(y));
diffs.forEach(([x, y]) => console.log("DIFF", x.title, JSON.stringify(x.settings), "->", JSON.stringify(y.settings), x.section, y.section));
const all = parseDeck(fs.readFileSync(new URL("../../src/deck.dtab", import.meta.url), "utf8"));
console.log({ others: a.length, same: a.length - diffs.length, movedTo: [...NEW].length, mainCount: all.filter((s) => s.part === "main").length });
