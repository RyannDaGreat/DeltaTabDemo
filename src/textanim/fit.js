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
 * Pure function. Index of the first line that differs between two texts (the shorter length if one is a prefix).
 *
 * @example firstChangedLine("a\nb\nc", "a\nB\nc") // 1
 * @example firstChangedLine("a\nb", "a\nb\nc") // 2
 * @example firstChangedLine("a", "a") // 0
 */
export function firstChangedLine(a, b) {
  const x = a.split("\n"), y = b.split("\n");
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return i;
  return x.length === y.length ? 0 : Math.min(x.length, y.length);
}

/**
 * Pure function. Scroll offset (px) that keeps `line` visible: 0 when everything fits, else the line is
 * centered in the visible area, clamped to the content.
 *
 * @param {number} line - Line to show (0-based)
 * @param {number} lines - Total lines
 * @param {number} lineH - Scaled line height in px
 * @param {number} visible - Visible height in px
 * @returns {number}
 *
 * @example followScroll(30, 40, 10, 500) // 0
 * @example followScroll(30, 100, 10, 500) // 55
 * @example followScroll(95, 100, 10, 500) // 500
 */
export function followScroll(line, lines, lineH, visible) {
  const content = lines * lineH;
  if (content <= visible) return 0;
  return Math.min(content - visible, Math.max(0, line * lineH - visible / 2 + lineH / 2));
}

/**
 * Pure function. Clamps a scroll offset (px) to the content: 0 at the top, and no further than the last line
 * reaching the bottom of the visible area.
 *
 * @param {number} value - Wanted offset
 * @param {number} lines - Total lines
 * @param {number} lineH - Scaled line height in px
 * @param {number} visible - Visible height in px
 * @returns {number}
 *
 * @example clampScroll(300, 100, 10, 500) // 300
 * @example clampScroll(900, 100, 10, 500) // 500
 * @example clampScroll(50, 20, 10, 500) // 0
 */
export function clampScroll(value, lines, lineH, visible) {
  return Math.min(Math.max(0, lines * lineH - visible), Math.max(0, value));
}
