/**
 * Pure function. The one span that differs between two texts: keep the longest common start, then the longest
 * common end that doesn't overlap it; what's left is removed from `from` and added in `to`.
 *
 * @param {string} from - Old text
 * @param {string} to - New text
 * @returns {{start: number, removed: string, added: string}}
 *
 * @example editHunk("person\n\tbob", "people\n\tbob") // {start: 2, removed: "rson", added: "ople"}
 * @example editHunk("a\nb\nc", "a\nc") // {start: 2, removed: "b\n", added: ""}
 */
export function editHunk(from, to) {
  let start = 0;
  while (start < from.length && start < to.length && from[start] === to[start]) start++;
  let end = 0; // length of the common ending, not overlapping the common start
  while (end < from.length - start && end < to.length - start && from.at(-1 - end) === to.at(-1 - end)) end++;
  return { start, removed: from.slice(start, from.length - end), added: to.slice(start, to.length - end) };
}

/**
 * Pure function. A pure deletion of whole lines can be described from several start points (the removed text
 * slides along repeated characters). Slides it back to start at a line start when it can, as an editor selects.
 *
 * @param {string} from - Old text
 * @param {{start: number, removed: string, added: string}} hunk - From editHunk
 * @returns {{start: number, removed: string, added: string}}
 *
 * @example alignToLines("people\n\tname Bob\n\tage 24", editHunk("people\n\tname Bob\n\tage 24", "people\n\tage 24")) // {start: 7, removed: "\tname Bob\n", added: ""}
 */
export function alignToLines(from, { start, removed, added }) {
  if (added || !removed.includes("\n")) return { start, removed, added };
  while (start > 0 && from[start - 1] !== "\n" && from[start - 1] === removed.at(-1)) {
    start--;
    removed = from[start] + removed.slice(0, -1);
  }
  return { start, removed, added };
}

/**
 * Pure function. Lines [first, last] when `to` is `from` with a block of two or more consecutive lines all
 * commented (a space added after each line's leading tabs) or all uncommented (that space removed); else null.
 * Editors do this to a selection in one keystroke.
 *
 * @param {string} from - Old text
 * @param {string} to - New text
 * @returns {{first: number, last: number} | null} 0-based line numbers
 *
 * @example blockComment("cube\n\tcolor red\n\tsize 2", "cube\n\t color red\n\t size 2") // {first: 1, last: 2}
 * @example blockComment("cube\n\tcolor red", "cube\n\t color red") // null
 */
export function blockComment(from, to) {
  const a = from.split("\n"), b = to.split("\n");
  if (a.length !== b.length) return null;
  const toggled = (x, y) => {
    const tabs = x.match(/^\t*/)[0];
    return y === tabs + " " + x.slice(tabs.length) || x === tabs + " " + y.slice(tabs.length);
  };
  const changed = a.map((line, i) => line !== b[i]);
  const first = changed.indexOf(true), last = changed.lastIndexOf(true);
  if (first < 0 || last === first) return null;
  for (let i = first; i <= last; i++) if (!toggled(a[i], b[i])) return null;
  return { first, last };
}

/**
 * Pure function. Frames of a person editing `from` into `to`: keep the common start and end, backspace
 * what lies between one character at a time, then type its replacement one character at a time.
 * (A character diff instead interleaves tiny deletions and insertions, which no person does.)
 *
 * @param {string} from - Starting text
 * @param {string} to - Final text
 * @returns {{text: string, caret: number}[]} Frames, the last one equal to `to`
 *
 * @example typingFrames("person\n\tbob", "people\n\tbob").map(f => f.text) // ["perso\n\tbob", "pers\n\tbob", "per\n\tbob", "pe\n\tbob", "peo\n\tbob", "peop\n\tbob", "peopl\n\tbob", "people\n\tbob"]
 * @example typingFrames("ab", "abc").map(f => f.text) // ["abc"]
 * @example typingFrames("a", "ab\nc").map(f => f.text) // ["ab", "ab\n", "ab\nc"]
 * @example typingFrames("cat", "cut").map(f => f.text) // ["ct", "cut"]
 * @example typingFrames("x", "x") // []
 */
export function typingFrames(from, to) {
  const { start, removed, added } = editHunk(from, to);
  const head = from.slice(0, start), tail = from.slice(start + removed.length);
  const frames = [];
  for (let i = removed.length - 1; i >= 0; i--) frames.push({ text: head + removed.slice(0, i) + tail, caret: start + i });
  for (let i = 1; i <= added.length; i++) frames.push({ text: head + added.slice(0, i) + tail, caret: start + i });
  return frames;
}

/**
 * Pure function. Code offsets [start, end) covering lines first..last (0-based), without the final newline.
 *
 * @param {string} text - Code
 * @param {number} first - First line
 * @param {number} last - Last line
 * @returns {[number, number]}
 *
 * @example lineSpan("cube\n\tcolor red\n\tsize 2", 1, 2) // [5, 23]
 */
export function lineSpan(text, first, last) {
  const lines = text.split("\n");
  const start = lines.slice(0, first).reduce((n, line) => n + line.length + 1, 0);
  const end = start + lines.slice(first, last + 1).join("\n").length;
  return [start, end];
}

/**
 * Pure function. Collapses runs of steps that each delete one line at the same place (a block of lines deleted
 * top to bottom) into one step, so the block can be selected and deleted at once.
 *
 * @param {string} from - Text before the first step
 * @param {string[]} steps - Intermediate texts, as from editSteps
 * @returns {string[]}
 *
 * @example mergeDeletions("a\nb\nc\nd", ["a\nc\nd", "a\nd", "a\nd\ne"]) // ["a\nd", "a\nd\ne"]
 */
export function mergeDeletions(from, steps) {
  const lineCount = (t) => t.split("\n").length;
  const out = [];
  let runAt = null; // offset where the current run of line deletions happens
  steps.forEach((step, i) => {
    const before = i ? steps[i - 1] : from;
    const at = lineCount(step) === lineCount(before) - 1 ? editHunk(before, step).start : null;
    if (at !== null && at === runAt) out[out.length - 1] = step;
    else out.push(step);
    runAt = at;
  });
  return out;
}
