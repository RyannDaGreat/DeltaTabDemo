import { createHighlighter } from "shiki";
import dtab from "deltatab";
import dtabGrammar from "deltatab/vscode/syntaxes/dtab.tmLanguage.json";
import nestedTextGrammar from "./nestedtext.tmLanguage.json";
import headers from "deltatab/vscode/headers.js";
import { THEME, COLORS } from "./theme.js";
import { markWhitespace, paintSpans } from "./tokens.js";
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
    langs: [...EMBEDDED_LANGS, { ...dtabGrammar, name: "dtab", embeddedLangs: EMBEDDED_LANGS }, nestedTextGrammar],
  });
  return highlighterPromise;
}

// What the grammar cannot see (it reads one line at a time): the editor plugins' lookahead colors.
const LOOKAHEAD_COLORS = { dtabBlockKey: COLORS.blockKey, dtabBlockTag: COLORS.blockTag, dtabLeafKey: COLORS.keyLeaf };

/**
 * Query (uses the highlighter). Shiki tokens for dtab, with a multiline string's header key and tag repainted
 * as the dtab editor plugins paint them (deltatab's headers.js looks ahead for the deeper lines).
 *
 * @param {object} highlighter - From getHighlighter()
 * @param {string} code - dtab text
 * @returns {object} codeToTokens's result
 */
export function dtabTokens(highlighter, code) {
  const result = highlighter.codeToTokens(code, { lang: "dtab", theme: THEME.name });
  const spans = headers.lookaheadTokens(code.split("\n"), dtab.KEY).map((s) => ({ ...s, color: LOOKAHEAD_COLORS[s.type] }));
  return { ...result, tokens: paintSpans(result.tokens, spans) };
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
  const { tokens } = dtabTokens(highlighter, code);
  const marked = markWhitespace(toKeyedTokens(code, tokens).tokens, tabSize, "→", "·");
  const span = (t) => {
    if (t.content === "\n") return "\n";
    const cls = t.htmlClass ? ` class="${t.htmlClass}"` : "";
    const style = t.color ? ` style="color:${t.color}"` : "";
    return `<span${cls}${style}>${escapeHtml(t.content)}</span>`;
  };
  return marked.map(span).join("") + "\n";
}
