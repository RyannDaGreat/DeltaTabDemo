import dtab from "deltatab";
import { PREVIEW_LANGS } from "./preview.js";

/*
 * SEMANTIC BINDING: deck-format
 * Turns src/deck.dtab into slides. The format is documented in the comment header of src/deck.dtab.
 */

/** Settings every slide has. A slide's own settings override these and carry forward to later slides. */
export const DEFAULT_SETTINGS = {
  split: 0.5, // left/right boundary: fraction of width for the left column (dtab above, scene below)
  lsplit: 1, // left column top/bottom boundary; 1 = dtab only, < 1 shows the 3D scene below it
  anim: "edit", // how the dtab pane changes: edit | type | restructure | retype | move | snap (see AnimatedCode.svelte)
  cursor: "on", // on: big deletions and block comments are drag-selected first, as in an editor | off
  tabs: "hide", // tab glyphs in the dtab pane: show | hide
  spaces: "hide", // space glyphs in the dtab pane: show | hide
  highlight: "on", // syntax colors in the code panes: on | off (plain text)
  preview: "json", // right pane language: json (dtab's output) | yaml | toml | nestedtext (for comparison)
  scalars: "strings", // JSON preview values: strings (what dtab gives the program) | native (numbers and booleans typed)
  json: "expanded", // JSON layout: expanded (every entry on its own line) | compact (short containers on one line)
  zoom: 2, // dtab text size, times the base code size; change it only where the text changes entirely
  jsonzoom: 1.6, // right pane text size (any preview language), same unit
  scroll: "auto", // dtab pane: auto (follow the edit) | a line number | the start of a line, pinned at the top
};

const RANGES = { split: [0, 1], lsplit: [0, 1], zoom: [0.3, 5], jsonzoom: [0.3, 5] };
const CHOICES = { anim: ["edit", "type", "restructure", "retype", "move", "snap"], cursor: ["on", "off"], tabs: ["show", "hide"], spaces: ["show", "hide"], highlight: ["on", "off"], json: ["expanded", "compact"], preview: PREVIEW_LANGS, scalars: ["strings", "native"] };
const PER_SLIDE = new Set(["title", "note", "dtab", "section", "source"]);
const FREE_TEXT = new Set(["scroll"]); // settings whose value is any text (checked against the slide's dtab)

/**
 * Pure function. Validates and converts one setting from its dtab string.
 *
 * @param {string} key - Setting name
 * @param {string} value - Raw string from the deck
 * @param {string} where - Location for error messages
 * @returns {number|string}
 *
 * @example settingValue("split", ".4", "slide 2") // 0.4
 * @example settingValue("anim", "type", "slide 2") // "type"
 * Throws on a bad value, e.g. settingValue("anim", "fly", "slide 2"): slide 2: anim must be one of edit, type, retype, move (got "fly")
 */
export function settingValue(key, value, where) {
  if (!(key in DEFAULT_SETTINGS)) throw new Error(`${where}: unknown key "${key}"`);
  if (FREE_TEXT.has(key)) return value;
  if (key in RANGES) {
    const [lo, hi] = RANGES[key];
    const n = Number(value);
    if (value.trim() === "" || !Number.isFinite(n) || n < lo || n > hi) throw new Error(`${where}: ${key} must be a number from ${lo} to ${hi} (got "${value}")`);
    return n;
  }
  if (!CHOICES[key].includes(value)) throw new Error(`${where}: ${key} must be one of ${CHOICES[key].join(", ")} (got "${value}")`);
  return value;
}

/**
 * Pure function. Parses the deck text into slides, folding settings and dtab text forward
 * (a slide that sets nothing keeps the previous slide's values; a slide without `dtab` keeps the previous text).
 *
 * Each slide also lists `sets`: the setting keys it writes itself (its deltas), and its `section`
 * (a slide's `section` starts a new one; later slides stay in it).
 *
 * @param {string} text - Contents of deck.dtab
 * The optional `appendix` list has the same format; its slides follow the main ones, marked part "appendix".
 *
 * @returns {{title: string, note: string, dtab: string, section: string, settings: object, sets: string[], part: string, number: number}[]}
 *
 * @example parseDeck("slides\n\t,\n\t\tdtab dtab\n\t\t\tname Bob\n\t,\n\t\tsplit .3").map(s => [s.dtab, s.settings.split, s.sets]) // [["name Bob", 0.5, []], ["name Bob", 0.3, ["split"]]]
 */
const PART_HEADERS = { main: "slides", appendix: "appendix" }; // a part's top-level key in deck.dtab
const ENTRY_LINE = "\t,"; // starts a slide entry
const DTAB_LINE = "\t\tdtab dtab"; // starts a slide's dtab block; its lines are three tabs deep

/**
 * Pure function. The deck text with one slide's dtab replaced, every other line untouched (comments, notes and
 * layout survive). A slide that inherited its text gets its own dtab block, at the end of its entry.
 *
 * @param {string} text - Contents of deck.dtab
 * @param {string} part - "main" or "appendix"
 * @param {number} number - 1-based slide number in that part
 * @param {string} dtabText - The slide's new dtab (trailing newlines are dropped: a block cannot end in blank lines)
 * @returns {string}
 *
 * @example replaceSlideDtab("slides\n\t,\n\t\ttitle A\n\t\tdtab dtab\n\t\t\tx 1\n\t,\n\t\ttitle B", "main", 1, "x 2\ny 3\n")
 * // "slides\n\t,\n\t\ttitle A\n\t\tdtab dtab\n\t\t\tx 2\n\t\t\ty 3\n\t,\n\t\ttitle B"
 * @example replaceSlideDtab("slides\n\t,\n\t\ttitle A\n\t,\n\t\ttitle B\n", "main", 2, "z 1")
 * // "slides\n\t,\n\t\ttitle A\n\t,\n\t\ttitle B\n\t\tdtab dtab\n\t\t\tz 1\n"
 */
export function replaceSlideDtab(text, part, number, dtabText) {
  const lines = text.split("\n");
  const header = lines.indexOf(PART_HEADERS[part]);
  if (header < 0) throw new Error(`deck: no "${PART_HEADERS[part]}" list`);
  const inPart = (i) => i < lines.length && (lines[i] === "" || lines[i].startsWith("\t"));
  let start = -1;
  for (let i = header + 1, seen = 0; inPart(i); i++) if (lines[i] === ENTRY_LINE && ++seen === number) (start = i), (i = lines.length);
  if (start < 0) throw new Error(`deck: ${part} has no slide ${number}`);
  let end = start + 1;
  while (inPart(end) && lines[end] !== ENTRY_LINE) end++;
  while (lines[end - 1] === "") end--; // blank lines before the next entry are spacing, not this entry's
  const block = dtabText.replace(/\n+$/, "").split("\n").map((line) => "\t\t\t" + line); // blank lines keep the indent, as the deck writes them
  const dtabAt = lines.slice(start, end).indexOf(DTAB_LINE);
  if (dtabAt < 0) return [...lines.slice(0, end), DTAB_LINE, ...block, ...lines.slice(end)].join("\n");
  const first = start + dtabAt + 1;
  let last = first;
  while (last < end && (lines[last] === "" || lines[last].startsWith("\t\t\t"))) last++;
  return [...lines.slice(0, first), ...block, ...lines.slice(last)].join("\n");
}

/**
 * Pure function. The 0-based line a `scroll` setting puts at the top of the dtab pane, or null for "auto"
 * (the pane follows the line being edited). A whole number is a 1-based line number; any other text picks the
 * first line that starts with it after its leading tabs (so it survives edits above it).
 *
 * @param {string} text - The slide's dtab text
 * @param {string} scroll - The setting: auto, a line number, or the start of a line
 * @returns {number|null}
 *
 * @example scrollLine("slides\n\t,\n\t\ttitle Lists\n\t\tnote x", "title Lists") // 2
 * @example scrollLine("a\nb\nc", "3") // 2
 * @example scrollLine("a\nb", "auto") // null
 * Throws when no line starts with the text, e.g. scrollLine("a", "title Nope"): no line starts with "title Nope"
 */
export function scrollLine(text, scroll) {
  if (scroll === "auto") return null;
  if (/^\d+$/.test(scroll)) return Math.max(0, Number(scroll) - 1);
  const line = text.split("\n").findIndex((l) => l.replace(/^\t+/, "").startsWith(scroll));
  if (line < 0) throw new Error(`no line starts with "${scroll}"`);
  return line;
}

export function parseDeck(text) {
  const deck = dtab.parse(text);
  if (!Array.isArray(deck.slides)) throw new Error("deck: needs a `slides` list (lines of `,` entries)");
  if (deck.appendix !== undefined && !Array.isArray(deck.appendix)) throw new Error("deck: `appendix` must be a list like `slides`");
  const defaults = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(deck.defaults || {})) defaults[key] = settingValue(key, value, "defaults");
  return [...parsePart(deck.slides, "main", defaults, text), ...parsePart(deck.appendix || [], "appendix", defaults, text)];
}

/**
 * Pure function. Parses one list of slides (the main talk or the appendix); each starts from the defaults.
 *
 * @param {object[]} list - Raw slides from the deck's dtab
 * @param {string} part - "main" or "appendix"
 * @param {object} defaults - Settings in effect before the first slide
 * @param {string} [deckText=""] - The whole deck file, for slides with `source deck`
 * @returns {object[]} Slides as parseDeck describes, each with its part and its 1-based number in it
 *
 * @example parsePart([{title: "A", dtab: "x 1"}, {title: "B"}], "appendix", DEFAULT_SETTINGS).map(s => [s.part, s.number, s.dtab]) // [["appendix", 1, "x 1"], ["appendix", 2, "x 1"]]
 */
export function parsePart(list, part, defaults, deckText = "") {
  let settings = defaults;
  let code = "";
  let source = null; // "deck" while the text shown is the whole deck file (it carries forward with the text)
  let section = "";
  return list.map((slide, i) => {
    const where = (part === "main" ? "slide " : "appendix slide ") + (i + 1);
    const sets = [];
    for (const [key, value] of Object.entries(slide)) {
      if (PER_SLIDE.has(key)) continue;
      if (typeof value !== "string") throw new Error(`${where}: "${key}" must be a string`);
      settings = { ...settings, [key]: settingValue(key, value, where) };
      sets.push(key);
    }
    if ("dtab" in slide) (code = slide.dtab), (source = null);
    if ("source" in slide) {
      if (slide.source !== "deck") throw new Error(`${where}: source must be "deck"`);
      code = deckText;
      source = "deck";
    }
    if ("section" in slide) section = slide.section;
    let top;
    try {
      top = scrollLine(code, settings.scroll);
    } catch (e) {
      throw new Error(`${where}: scroll: ${e.message}`);
    }
    return { title: slide.title || "", note: slide.note || "", dtab: code, source, scrollLine: top, section, settings, sets, part, number: i + 1 };
  });
}

/**
 * Pure function. First and last deck index of a part.
 *
 * @param {{part: string}[]} slides - Parsed deck
 * @param {string} part - "main" or "appendix"
 * @returns {[number, number]}
 *
 * @example partRange([{part: "main"}, {part: "main"}, {part: "appendix"}], "appendix") // [2, 2]
 */
export function partRange(slides, part) {
  return [slides.findIndex((s) => s.part === part), slides.findLastIndex((s) => s.part === part)];
}

/**
 * Pure function. Whether moving from slide `from` to slide `to` passes a slide that sets `key`
 * (going forward: a slide in (from, to]; going back: one in (to, from], whose change is undone).
 * When it is false, the presenter's own arrangement (a dragged split) stays.
 *
 * @param {{sets: string[]}[]} slides - Parsed deck
 * @param {number} from - Current slide index
 * @param {number} to - Target slide index
 * @param {string} key - Setting name
 * @returns {boolean}
 *
 * @example crossesSetting([{sets: []}, {sets: ["split"]}, {sets: []}], 0, 2, "split") // true
 * @example crossesSetting([{sets: []}, {sets: ["split"]}, {sets: []}], 1, 2, "split") // false
 * @example crossesSetting([{sets: []}, {sets: ["split"]}, {sets: []}], 2, 0, "split") // true
 */
export function crossesSetting(slides, from, to, key) {
  const [lo, hi] = from < to ? [from + 1, to] : [to + 1, from];
  for (let i = lo; i <= hi; i++) if (slides[i].sets.includes(key)) return true;
  return false;
}

/**
 * Pure function. Groups slides into consecutive sections, keeping each slide's deck index.
 *
 * @param {{section: string}[]} slides - Parsed deck
 * @returns {{name: string, slides: {index: number, slide: object}[]}[]}
 *
 * @example groupSections([{section: "A"}, {section: "A"}, {section: "B"}]).map(g => [g.name, g.slides.map(s => s.index)]) // [["A", [0, 1]], ["B", [2]]]
 */
export function groupSections(slides) {
  const groups = [];
  slides.forEach((slide, index) => {
    if (!groups.length || groups.at(-1).name !== slide.section) groups.push({ name: slide.section, slides: [] });
    groups.at(-1).slides.push({ index, slide });
  });
  return groups;
}
