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
  let start = 0;
  while (start < from.length && start < to.length && from[start] === to[start]) start++;
  let end = 0; // length of the common ending, not overlapping the common start
  while (end < from.length - start && end < to.length - start && from.at(-1 - end) === to.at(-1 - end)) end++;
  const head = from.slice(0, start), tail = from.slice(from.length - end);
  const removed = from.slice(start, from.length - end), added = to.slice(start, to.length - end);
  const frames = [];
  for (let i = removed.length - 1; i >= 0; i--) frames.push({ text: head + removed.slice(0, i) + tail, caret: start + i });
  for (let i = 1; i <= added.length; i++) frames.push({ text: head + added.slice(0, i) + tail, caret: start + i });
  return frames;
}
