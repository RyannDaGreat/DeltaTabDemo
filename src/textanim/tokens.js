/*
 * Pure transforms on shiki-magic-move keyed tokens ({content, offset, key, color, htmlClass}).
 * A '\n' token ends each line. Offsets index into the source code string.
 */

/**
 * Pure function. Splits whitespace into its own tokens so it can be shown or hidden by CSS.
 * Each tab becomes a "ws-tab" token: a glyph then spaces up to the next line-relative tab stop.
 * Each run of spaces that is a token of its own (dtab's key/value separator, a comment's leading space)
 * becomes a "ws-space" token of dots; spaces inside a value stay plain. Needed because magic move draws tokens as
 * inline-blocks, and a raw tab inside an inline-block aligns to the block, not the line.
 * Call it after key matching (it changes content lengths). Derived keys stay stable across slides.
 *
 * @param {object[]} tokens - Keyed tokens
 * @param {number} tabSize - Columns per tab stop
 * @param {string} tabGlyph - Character drawn at the start of a tab
 * @param {string} spaceGlyph - Character drawn for each space (same width in a monospace font)
 * @returns {object[]} New tokens
 *
 * @example markWhitespace([{content:"a",key:"1"},{content:"\t",key:"2"},{content:"b c",key:"3"}], 4, "→", "·").map(t => [t.content, t.htmlClass || ""])
 * // [["a",""], ["→  ","ws-tab"], ["b c",""]]
 * @example markWhitespace([{content:"k",key:"1"},{content:" ",key:"2"},{content:"v w",key:"3"}], 4, "→", "·").map(t => t.content)
 * // ["k", "·", "v w"]
 * @example markWhitespace([{content:"\t\tx",key:"1"}], 2, "→", "·").map(t => t.content)
 * // ["→ ", "→ ", "x"]
 */
export function markWhitespace(tokens, tabSize, tabGlyph, spaceGlyph) {
  let column = 0;
  return tokens.flatMap((token) => {
    if (token.content === "\n") {
      column = 0;
      return [token];
    }
    const ownToken = /^[ \t]+$/.test(token.content);
    const runs = token.content.match(ownToken ? /\t|[ ]+/g : /\t|[^\t]+/g) || [];
    return runs.map((run, i) => {
      const key = runs.length === 1 ? token.key : token.key + "~" + i;
      if (run === "\t") {
        const width = tabSize - (column % tabSize);
        column += width;
        const { color, ...rest } = token;
        return { ...rest, key, content: (tabGlyph + " ".repeat(width)).slice(0, width), htmlClass: "ws-tab" };
      }
      column += run.length;
      if (ownToken) {
        const { color, ...rest } = token;
        return { ...rest, key, content: spaceGlyph.repeat(run.length), htmlClass: "ws-space" };
      }
      return { ...token, key, content: run };
    });
  });
}

/**
 * Pure function. Inserts an empty caret token (htmlClass "caret") at a code offset, splitting a token if needed.
 *
 * @param {object[]} tokens - Keyed tokens
 * @param {number} offset - Caret position in the code string
 * @returns {object[]} New tokens with one caret token
 *
 * @example insertCaret([{content:"ab",offset:0,key:"k"},{content:"\n",offset:2,key:"n"}], 1).map(t => t.content)
 * // ["a", "", "b", "\n"]
 * @example insertCaret([{content:"ab",offset:0,key:"k"},{content:"\n",offset:2,key:"n"}], 2).map(t => t.htmlClass || t.content)
 * // ["ab", "caret", "\n"]
 */
export function insertCaret(tokens, offset) {
  const caret = { content: "", offset, key: "caret", htmlClass: "caret" };
  const out = [];
  let placed = false;
  for (const token of tokens) {
    const end = token.offset + token.content.length;
    if (!placed && token.content !== "\n" && token.offset < offset && offset < end) {
      const cut = offset - token.offset;
      out.push({ ...token, content: token.content.slice(0, cut) }, caret, { ...token, content: token.content.slice(cut), offset, key: token.key + "-tail" });
      placed = true;
      continue;
    }
    if (!placed && token.offset >= offset) {
      out.push(caret);
      placed = true;
    }
    out.push(token);
  }
  if (!placed) out.push(caret);
  return out;
}

/**
 * Pure function. Recolors JSON keys whose value is an object or array, so JSON matches dtab's
 * two key colors (container keys vs leaf keys). Works on a line's text, so it is independent of how Shiki split the tokens.
 *
 * @param {object[]} tokens - Keyed JSON tokens
 * @param {string} leafColor - Color the theme gives every JSON key
 * @param {string} objectColor - Color for keys of containers
 * @returns {object[]} New tokens
 *
 * @example recolorJsonContainerKeys([{content:'"a"',color:"L"},{content:": {",color:"P"},{content:"\n"}], "L", "O").map(t => t.color)
 * // ["O", "P", undefined]
 * @example recolorJsonContainerKeys([{content:'people',color:"#5FD7FF"},{content:'"'},{content:': {'},{content:"\n"}], "#5fd7ff", "O")[0].color
 * // "O"
 * @example recolorJsonContainerKeys([{content:'"a"',color:"L"},{content:': "x"',color:"V"},{content:"\n"}], "L", "O").map(t => t.color)
 * // ["L", "V", undefined]
 */
export function recolorJsonContainerKeys(tokens, leafColor, objectColor) {
  const leaf = leafColor.toLowerCase();
  const out = tokens.map((t) => ({ ...t }));
  let lineStart = 0;
  for (let i = 0; i <= out.length; i++) {
    if (i < out.length && out[i].content !== "\n") continue;
    const line = out.slice(lineStart, i);
    const keyIdx = line.map((t, j) => (t.color?.toLowerCase() === leaf ? j : -1)).filter((j) => j >= 0);
    if (keyIdx.length) {
      const rest = line.slice(keyIdx.at(-1) + 1).map((t) => t.content).join("");
      if (/^"?\s*:\s*[[{]/.test(rest)) keyIdx.forEach((j) => (line[j].color = objectColor));
    }
    lineStart = i + 1;
  }
  return out;
}

/**
 * Pure function. Marks code offsets [start, end) as selected: tokens in the range get `selectedStyle` merged
 * into their htmlStyle, splitting tokens at the edges. Newline tokens are left alone.
 *
 * @param {object[]} tokens - Keyed tokens
 * @param {number} start - First selected offset
 * @param {number} end - Offset after the last selected character
 * @param {object} selectedStyle - Inline style for selected text, e.g. {background: "var(--selection-bg)"}
 * @returns {object[]} New tokens
 *
 * @example markSelection([{content:"color red",offset:0,key:"k"}], 6, 9, {background:"blue"}).map(t => [t.content, t.htmlStyle ? "sel" : ""])
 * // [["color ",""], ["red","sel"]]
 * @example markSelection([{content:"ab",offset:0,key:"a"},{content:"\n",offset:2,key:"n"},{content:"cd",offset:3,key:"c"}], 1, 4, {background:"blue"}).map(t => [t.content, t.htmlStyle ? "sel" : ""])
 * // [["a",""], ["b","sel"], ["\n",""], ["c","sel"], ["d",""]]
 */
export function markSelection(tokens, start, end, selectedStyle) {
  return tokens.flatMap((token) => {
    const tokenEnd = token.offset + token.content.length;
    if (token.content === "\n" || tokenEnd <= start || token.offset >= end) return [token];
    const cuts = [token.offset, Math.max(start, token.offset), Math.min(end, tokenEnd), tokenEnd];
    const parts = [];
    for (let i = 0; i < 3; i++) {
      if (cuts[i] === cuts[i + 1]) continue;
      const part = { ...token, offset: cuts[i], content: token.content.slice(cuts[i] - token.offset, cuts[i + 1] - token.offset), key: token.key + "-s" + i };
      if (i === 1) part.htmlStyle = { ...token.htmlStyle, ...selectedStyle };
      parts.push(part);
    }
    return parts;
  });
}

/**
 * Pure function. Repaints column spans of highlighted lines, splitting tokens at the span edges.
 *
 * @param {{content: string, offset: number, color?: string}[][]} lines - Shiki token lines (codeToTokens)
 * @param {{line: number, start: number, end: number, color: string}[]} spans - 0-based line, [start, end) columns
 * @returns {object[][]} The same lines, with the spans' tokens in the spans' colors
 *
 * @example paintSpans([[{content: "click js", offset: 0, color: "c"}]], [{line: 0, start: 0, end: 5, color: "y"}]).flat().map(t => [t.content, t.color])
 * // [["click", "y"], [" js", "c"]]
 */
export function paintSpans(lines, spans) {
  return lines.map((line, n) => {
    const here = spans.filter((span) => span.line === n);
    if (!here.length) return line;
    let column = 0;
    return line.flatMap((token) => {
      const first = column, last = column + token.content.length;
      column = last;
      const cuts = [first, ...here.flatMap((s) => [s.start, s.end]).filter((c) => c > first && c < last).sort((a, b) => a - b), last];
      return cuts.slice(1).map((end, i) => {
        const start = cuts[i];
        const span = here.find((s) => s.start <= start && end <= s.end);
        const piece = { ...token, content: token.content.slice(start - first, end - first), offset: token.offset + start - first };
        return span ? { ...piece, color: span.color } : piece;
      });
    });
  });
}

/**
 * Pure function. Colored document ranges from per-line tokens (as Shiki gives them: each line's tokens spell the
 * line exactly). Tokens without a color are skipped; lines are joined by one newline.
 *
 * @param {{content: string, color?: string}[][]} lines - Tokens of each line
 * @returns {{from: number, to: number, color: string}[]} In document order
 *
 * @example colorRanges([[{content: "cube", color: "#d787d7"}, {content: "\t"}], [{content: "size", color: "#5fd7ff"}]])
 * // [{from: 0, to: 4, color: "#d787d7"}, {from: 6, to: 10, color: "#5fd7ff"}]
 */
export function colorRanges(lines) {
  const ranges = [];
  let offset = 0;
  for (const line of lines) {
    for (const token of line) {
      if (token.color && token.content) ranges.push({ from: offset, to: offset + token.content.length, color: token.color });
      offset += token.content.length;
    }
    offset += 1;
  }
  return ranges;
}

/**
 * Pure function. Tokens with each offset recomputed from the contents: a token starts where the previous one ended.
 * shiki-magic-move's toKeyedTokens gives an empty line's line break the offset of the next line's first token, and its
 * key matching goes by offset, so a new empty line made every word after it fade out and back in instead of gliding.
 *
 * @param {{content: string, offset: number}[]} tokens - Keyed tokens, line breaks included, spelling the text in order
 * @returns {{content: string, offset: number}[]}
 *
 * @example exactOffsets([{content: "\n", offset: 1}, {content: "cube", offset: 1}]).map((t) => t.offset) // [0, 1]
 */
export function exactOffsets(tokens) {
  let offset = 0;
  return tokens.map((token) => {
    const at = offset;
    offset += token.content.length;
    return { ...token, offset: at };
  });
}
