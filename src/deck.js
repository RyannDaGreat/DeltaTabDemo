import dtab from "deltatab";

/*
 * SEMANTIC BINDING: deck-format
 * Turns src/deck.dtab into slides. The format is documented in the comment header of src/deck.dtab.
 */

/** Settings every slide has. A slide's own settings override these and carry forward to later slides. */
export const DEFAULT_SETTINGS = {
  split: 0.5, // left/right boundary, fraction of width given to dtab
  rsplit: 1, // right pane top/bottom boundary; 1 = JSON only, < 1 shows the 3D scene below
  anim: "edit", // how the dtab pane changes: edit (line by line, top to bottom) | type (edit steps, typed) | move (one morph)
  tabs: "hide", // tab glyphs in the dtab pane: show | hide
  spaces: "hide", // space glyphs in the dtab pane: show | hide
  json: "expanded", // JSON layout: expanded (every entry on its own line) | compact (short containers on one line)
};

const NUMERIC = new Set(["split", "rsplit"]);
const CHOICES = { anim: ["edit", "type", "move"], tabs: ["show", "hide"], spaces: ["show", "hide"], json: ["expanded", "compact"] };
const PER_SLIDE = new Set(["title", "note", "dtab"]);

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
 * @example // settingValue("anim", "fly", "slide 2") throws: slide 2: anim must be one of move, type (got "fly")
 */
export function settingValue(key, value, where) {
  if (!(key in DEFAULT_SETTINGS)) throw new Error(`${where}: unknown key "${key}"`);
  if (NUMERIC.has(key)) {
    const n = Number(value);
    if (value.trim() === "" || !Number.isFinite(n) || n < 0 || n > 1) throw new Error(`${where}: ${key} must be a number from 0 to 1 (got "${value}")`);
    return n;
  }
  if (!CHOICES[key].includes(value)) throw new Error(`${where}: ${key} must be one of ${CHOICES[key].join(", ")} (got "${value}")`);
  return value;
}

/**
 * Pure function. Parses the deck text into slides, folding settings and dtab text forward
 * (a slide that sets nothing keeps the previous slide's values; a slide without `dtab` keeps the previous text).
 *
 * @param {string} text - Contents of deck.dtab
 * @returns {{title: string, note: string, dtab: string, settings: object}[]}
 *
 * @example parseDeck("slides\n\t,\n\t\tdtab dtab\n\t\t\tname Bob\n\t,\n\t\tsplit .3")
 * //   .map(s => [s.dtab, s.settings.split]) // [["name Bob", 0.5], ["name Bob", 0.3]]
 */
export function parseDeck(text) {
  const deck = dtab.parse(text);
  if (!Array.isArray(deck.slides)) throw new Error("deck: needs a `slides` list (lines of `,` entries)");
  let settings = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(deck.defaults || {})) settings[key] = settingValue(key, value, "defaults");
  let code = "";
  return deck.slides.map((slide, i) => {
    const where = `slide ${i + 1}`;
    for (const [key, value] of Object.entries(slide)) {
      if (PER_SLIDE.has(key)) continue;
      if (typeof value !== "string") throw new Error(`${where}: "${key}" must be a string`);
      settings = { ...settings, [key]: settingValue(key, value, where) };
    }
    if ("dtab" in slide) code = slide.dtab;
    return { title: slide.title || "", note: slide.note || "", dtab: code, settings };
  });
}
