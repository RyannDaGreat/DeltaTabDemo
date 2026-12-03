import { createHighlighter } from "shiki";
import dtabGrammar from "deltatab/vscode/syntaxes/dtab.tmLanguage.json";
import { THEME } from "./theme.js";
import { markWhitespace } from "./tokens.js";
import { toKeyedTokens } from "shiki-magic-move/core";

/** Languages the dtab grammar may embed in multiline strings, loaded up front so highlighting stays synchronous. */
const EMBEDDED_LANGS = ["json", "javascript", "python", "sql", "shellscript", "typescript", "yaml", "toml", "css", "html", "markdown"];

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

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/**
 * Query (uses the highlighter). Highlighted dtab as HTML spans, with tab and space glyph spans
 * (classes ws-tab / ws-space) so callers can show or hide them with CSS. Ends with a newline.
 *
 * @param {object} highlighter - From getHighlighter()
 * @param {string} code - dtab text
 * @param {number} tabSize - Columns per tab stop
 * @returns {string}
 */
export function dtabHtml(highlighter, code, tabSize) {
  if (!highlighter) return escapeHtml(code) + "\n";
  const { tokens } = highlighter.codeToTokens(code, { lang: "dtab", theme: THEME.name });
  const marked = markWhitespace(toKeyedTokens(code, tokens).tokens, tabSize, "→", "·");
  const span = (t) => {
    if (t.content === "\n") return "\n";
    const cls = t.htmlClass ? ` class="${t.htmlClass}"` : "";
    const style = t.color ? ` style="color:${t.color}"` : "";
    return `<span${cls}${style}>${escapeHtml(t.content)}</span>`;
  };
  return marked.map(span).join("") + "\n";
}
