import { ViewPlugin, Decoration } from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";
import { dtabTokens } from "../textanim/highlighter.js";
import { colorRanges } from "../textanim/tokens.js";

/**
 * Pure function (returns a CodeMirror extension). Colors dtab exactly as the slides do (dtabTokens: the dtab grammar,
 * multiline-string headers, embedded languages), recomputed on every edit.
 *
 * @param {object} highlighter - From getHighlighter(), already loaded
 * @returns {import("@codemirror/state").Extension}
 */
export function dtabHighlight(highlighter) {
  const marks = new Map(); // one decoration per color
  const mark = (color) => marks.get(color) ?? marks.set(color, Decoration.mark({ attributes: { style: `color: ${color}` } })).get(color);
  const build = (doc) => {
    const text = doc.toString();
    const lines = dtabTokens(highlighter, text).tokens;
    if (lines.reduce((n, line) => n + line.reduce((m, t) => m + t.content.length, 0) + 1, 0) !== text.length + 1) throw new Error("dtabHighlight: tokens do not spell the text");
    const builder = new RangeSetBuilder();
    for (const r of colorRanges(lines)) builder.add(r.from, r.to, mark(r.color));
    return builder.finish();
  };
  return ViewPlugin.define(
    (view) => ({
      decorations: build(view.state.doc),
      update(update) {
        if (update.docChanged) this.decorations = build(update.state.doc);
      },
    }),
    { decorations: (plugin) => plugin.decorations },
  );
}
