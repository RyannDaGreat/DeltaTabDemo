import { diffChars } from "diff";

/**
 * Pure function. Frames of a person editing `from` into `to`: each removed run is backspaced
 * one character at a time, then each added run is typed one character at a time, in document order.
 *
 * @param {string} from - Starting text
 * @param {string} to - Final text
 * @returns {{text: string, caret: number}[]} Frames, the last one equal to `to`
 *
 * @example typingFrames("ab", "abc").map(f => f.text) // ["abc"]
 * @example typingFrames("a", "ab\nc").map(f => f.text) // ["ab", "ab\n", "ab\nc"]
 * @example typingFrames("cat", "cut").map(f => f.text) // ["ct", "cut"]
 * @example typingFrames("x", "x") // []
 */
export function typingFrames(from, to) {
  const frames = [];
  let done = ""; // text already settled to its final form
  let pending = from; // the part of `from` not yet processed
  for (const part of diffChars(from, to)) {
    if (part.added) {
      for (let i = 1; i <= part.value.length; i++) {
        const text = done + part.value.slice(0, i) + pending;
        frames.push({ text, caret: done.length + i });
      }
      done += part.value;
    } else if (part.removed) {
      for (let i = part.value.length - 1; i >= 0; i--) {
        const text = done + part.value.slice(0, i) + pending.slice(part.value.length);
        frames.push({ text, caret: done.length + i });
      }
      pending = pending.slice(part.value.length);
    } else {
      done += part.value;
      pending = pending.slice(part.value.length);
    }
  }
  return frames;
}
