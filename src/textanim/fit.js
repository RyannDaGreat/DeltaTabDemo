/**
 * Pure function. Size of a text in character cells, with tabs expanded at tab stops.
 *
 * @param {string} code - Text
 * @param {number} tabSize - Columns per tab stop
 * @returns {{cols: number, lines: number}}
 *
 * @example textExtent("ab\n\tc", 4) // {cols: 5, lines: 2}
 * @example textExtent("", 4) // {cols: 0, lines: 1}
 */
export function textExtent(code, tabSize) {
  const lines = code.split("\n");
  const width = (line) => [...line].reduce((col, ch) => (ch === "\t" ? col + tabSize - (col % tabSize) : col + 1), 0);
  return { cols: Math.max(0, ...lines.map(width)), lines: lines.length };
}

/**
 * Pure function. Largest scale at which a text block fits inside a pane, capped by `maxScale`.
 *
 * @param {{cols: number, lines: number}} extent - From textExtent
 * @param {{charW: number, lineH: number}} cell - Unscaled character cell size in px
 * @param {{w: number, h: number}} pane - Available size in px
 * @param {number} fill - Fraction of the pane the text may use (0..1)
 * @param {number} maxScale - Upper bound
 * @returns {number}
 *
 * @example fitScale({cols: 10, lines: 2}, {charW: 10, lineH: 20}, {w: 200, h: 400}, 1, 9) // 2
 * @example fitScale({cols: 10, lines: 2}, {charW: 10, lineH: 20}, {w: 2000, h: 4000}, 1, 3) // 3
 */
export function fitScale(extent, cell, pane, fill, maxScale) {
  const w = Math.max(1, extent.cols) * cell.charW;
  const h = Math.max(1, extent.lines) * cell.lineH;
  return Math.min(maxScale, (pane.w * fill) / w, (pane.h * fill) / h);
}
