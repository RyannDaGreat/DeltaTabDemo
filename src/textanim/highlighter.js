import { createHighlighter } from "shiki";
import dtabGrammar from "deltatab/vscode/syntaxes/dtab.tmLanguage.json";
import { THEME } from "./theme.js";

/** Languages the dtab grammar may embed in multiline strings, loaded up front so highlighting stays synchronous. */
const EMBEDDED_LANGS = ["json", "javascript", "python", "sql", "shellscript", "typescript", "yaml", "css", "html", "markdown"];

let highlighterPromise;

/**
 * Query (loads grammars once, then cached). Returns the shared Shiki highlighter with dtab, JSON and embedded languages.
 *
 * Returns:
 *     Promise<Highlighter>
 */
export function getHighlighter() {
  highlighterPromise ||= createHighlighter({
    themes: [THEME],
    langs: [...EMBEDDED_LANGS, { ...dtabGrammar, name: "dtab", embeddedLangs: EMBEDDED_LANGS }],
  });
  return highlighterPromise;
}
