/*
 * The right pane's text: the parsed dtab as JSON (dtab's own output: every leaf a string), or as YAML or TOML
 * for comparison. YAML comes from deltatab's own toYAML (keeps comments; a leaf becomes a native number or
 * boolean only when it would print back the same). TOML uses the same scalar rule on the data.
 */
import dtabTools from "deltatab-tools/tools.js";
import { stringify as tomlStringify } from "smol-toml";
import { dump as nestedTextDump } from "nestedtext";
import { prettyJson } from "./prettyjson.js";

export const PREVIEW_LANGS = ["json", "yaml", "toml", "nestedtext"];
/** How each language is named in menus. */
export const LANG_NAMES = { json: "JSON", yaml: "YAML", toml: "TOML", nestedtext: "NestedText" };
const YAML_INDENT = 2;

/**
 * Pure function. Leaves that print back unchanged as a number or boolean become one (deltatab toYAML's rule);
 * all other leaves stay strings.
 *
 * @param {any} data - Parsed dtab (strings, objects, arrays)
 * @returns {any}
 *
 * @example nativeScalars({port: "8080", debug: "false", version: "1.10", host: "0.0.0.0", x: ".5"}) // {port: 8080, debug: false, version: "1.10", host: "0.0.0.0", x: ".5"}
 */
export function nativeScalars(data) {
  if (Array.isArray(data)) return data.map(nativeScalars);
  if (data && typeof data === "object") return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, nativeScalars(v)]));
  if (data === "true" || data === "false") return data === "true";
  const number = Number(data);
  return data !== "" && String(number) === data ? number : data;
}

/**
 * Pure function. The preview text for a parsed dtab.
 *
 * @param {string} lang - json | yaml | toml
 * @param {string} source - The dtab text (YAML keeps its comments)
 * @param {any} data - Its parsed data
 * @param {number} compactWidth - JSON only: columns a one-line container may use (0 = expanded)
 * @param {boolean} [native=false] - JSON only: numbers and booleans typed, as people write JSON by hand
 *     (YAML and TOML are always typed this way)
 * @returns {string}
 *
 * @example previewText("yaml", " note\nport 8080", {port: "8080"}, 0) // "# note\nport: 8080"
 * @example previewText("toml", " note\nport 8080", {port: "8080"}, 0) // "# note\nport = 8080"
 * @example previewText("json", "port 8080", {port: "8080"}, 0, true) // '{\n  "port": 8080\n}'
 */
/**
 * Pure function. The comment lines at the top of a dtab text, as # comment lines (TOML has comments; the
 * TOML writer does not carry them over, so the top comment is kept by hand, as toYAML keeps it).
 *
 * @param {string} source - dtab text
 * @returns {string} "# ..." lines, each ending in a newline ("" if none)
 *
 * @example leadingComments(" web app settings\nserver\n\tport 1") // "# web app settings\n"
 */
export function leadingComments(source) {
  const lines = [];
  for (const line of source.split("\n")) {
    if (!line.startsWith(" ")) break;
    lines.push("#" + line + "\n");
  }
  return lines.join("");
}

export function previewText(lang, source, data, compactWidth, native = false) {
  if (lang === "yaml") return dtabTools.toYAML(source, { tabSize: YAML_INDENT }).trimEnd();
  if (lang === "toml") return leadingComments(source) + tomlStringify(nativeScalars(data)).trimEnd();
  if (lang === "nestedtext") return leadingComments(source) + nestedTextDump(data).trimEnd(); // every value a string, as in dtab
  if (lang === "json") return prettyJson(native ? nativeScalars(data) : data, compactWidth);
  throw new Error(`preview: unknown language "${lang}" (use ${PREVIEW_LANGS.join(", ")})`);
}
