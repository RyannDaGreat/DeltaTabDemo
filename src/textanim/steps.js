import { diffChars } from "diff";

const INDENT_ONLY_SCORE = 0.95; // same line, different indentation: almost a keep
const MIN_SIMILARITY = 0.5; // below this, two lines are unrelated (delete one, insert the other)

/**
 * Pure function. Share of characters two lines have in common, 0..1 (Dice coefficient over a char diff).
 *
 * @example lineSimilarity("person", "people") // 0.5
 * @example lineSimilarity("abc", "xyz") // 0
 */
export function lineSimilarity(a, b) {
  if (!a.length && !b.length) return 1;
  const common = diffChars(a, b).filter((p) => !p.added && !p.removed).reduce((n, p) => n + p.value.length, 0);
  return (2 * common) / (a.length + b.length);
}

/**
 * Pure function. How well old line `a` turns into new line `b`: 1 equal, 0.95 indentation-only change,
 * else similarity if at least 0.5, else -Infinity (never pair them).
 *
 * @example pairScore("\tage 24", "\t\tage 24") // 0.95
 * @example pairScore("\tname Bob", "\tbob") // -Infinity
 */
export function pairScore(a, b) {
  if (a === b) return 1;
  if (a.replace(/^\t+/, "") === b.replace(/^\t+/, "")) return INDENT_ONLY_SCORE;
  const s = lineSimilarity(a, b);
  return s >= MIN_SIMILARITY ? s : -Infinity;
}

/**
 * Pure function. Monotonic line alignment maximizing total pair score (weighted LCS).
 *
 * @param {string[]} a - Old lines
 * @param {string[]} b - New lines
 * @returns {{op: "keep"|"change"|"delete"|"insert", a?: number, b?: number}[]} In document order
 *
 * @example alignLines(["x", "y"], ["x", "z", "y"]).map(o => o.op) // ["keep", "insert", "keep"]
 */
export function alignLines(a, b) {
  const n = a.length, m = b.length;
  const best = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) {
      const s = pairScore(a[i], b[j]);
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], s === -Infinity ? -Infinity : s + best[i + 1][j + 1]);
    }
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i === n) ops.push({ op: "insert", b: j++ });
    else if (j === m) ops.push({ op: "delete", a: i++ });
    else {
      const s = pairScore(a[i], b[j]);
      if (s !== -Infinity && best[i][j] === s + best[i + 1][j + 1]) ops.push({ op: s === 1 ? "keep" : "change", a: i++, b: j++ });
      else if (best[i][j] === best[i + 1][j]) ops.push({ op: "delete", a: i++ });
      else ops.push({ op: "insert", b: j++ });
    }
  }
  return ops;
}

/**
 * Pure function. True when two lines differ only in their leading tabs. A comment's leading space is not a tab,
 * so commenting a line is not a reindent.
 *
 * @param {string} a - Old line
 * @param {string} b - New line
 * @returns {boolean}
 *
 * @example reindentOnly("\t\tage 24", "\tage 24") // true
 * @example reindentOnly("\tage 24", "\t age 24") // false
 * @example reindentOnly("age 24", "age 24") // false
 */
export function reindentOnly(a, b) {
  return a !== b && a.replace(/^\t+/, "") === b.replace(/^\t+/, "");
}

/**
 * Pure function. Breaks an edit into the steps a person would make: first delete what goes (each run of
 * deleted lines is one step), then change or insert one line per step, top to bottom. Every step is a small
 * change, so an animation between consecutive steps never sends text far away. A run of lines that only change
 * their leading tabs (nothing typed between them) is one step, so the lines can glide together.
 *
 * With `openLines`, a new line is first opened empty and then filled, as a person types it: otherwise typing it
 * character by character would push the line below sideways until the newline arrives.
 *
 * @param {string} from - Old text
 * @param {string} to - New text
 * @param {boolean} [openLines=false] - Insert each new line as an empty line first (for typing)
 * @returns {string[]} Intermediate texts, ending with `to` ([] if equal)
 *
 * @example editSteps("cube", " note\ncube", true) // ["\ncube", " note\ncube"]
 * @example editSteps("person\n\tname Bob\n\tage 24", "people\n\tbob\n\t\tage 24\n\t\tcity Boston")
 * // ["person\n\tage 24", "people\n\tage 24", "people\n\tbob\n\tage 24", "people\n\tbob\n\t\tage 24", "people\n\tbob\n\t\tage 24\n\t\tcity Boston"]
 * @example editSteps("a", "a") // []
 * @example editSteps("people\n\tbob\n\t\tage 24\n\tbob", "bob\n\tage 24\nbob\n\tage 25", true)
 * // ["\tbob\n\t\tage 24\n\tbob", "bob\n\tage 24\nbob", "bob\n\tage 24\nbob\n", "bob\n\tage 24\nbob\n\tage 25"]
 */
export function editSteps(from, to, openLines = false) {
  if (from === to) return [];
  const a = from.split("\n"), b = to.split("\n");
  const ops = alignLines(a, b);
  const current = [...a];
  const steps = [];
  // Pass 1: deletions, top to bottom; a run of deleted lines (nothing kept or changed between) is one step.
  let pos = 0; // index in `current` of the next line to visit
  let lastWasDelete = false;
  for (const op of ops) {
    if (op.op === "insert") continue;
    if (op.op !== "delete") {
      pos++;
      lastWasDelete = false;
      continue;
    }
    current.splice(pos, 1);
    if (lastWasDelete) steps[steps.length - 1] = current.join("\n");
    else steps.push(current.join("\n"));
    lastWasDelete = true;
  }
  // Pass 2: changes and insertions, top to bottom, one line per step (a run of reindents is one step).
  pos = 0;
  let lastWasReindent = false;
  for (const op of ops) {
    if (op.op === "delete") continue;
    if (op.op === "keep") {
      pos++;
      continue;
    }
    if (op.op === "change" && reindentOnly(current[pos], b[op.b])) {
      current[pos++] = b[op.b];
      if (lastWasReindent) steps[steps.length - 1] = current.join("\n");
      else steps.push(current.join("\n"));
      lastWasReindent = true;
      continue;
    }
    lastWasReindent = false;
    if (op.op === "change") current[pos++] = b[op.b];
    else if (openLines && b[op.b] !== "") {
      current.splice(pos, 0, "");
      steps.push(current.join("\n"));
      current[pos++] = b[op.b];
    } else current.splice(pos++, 0, b[op.b]);
    steps.push(current.join("\n"));
  }
  if (steps.at(-1) !== to) throw new Error("editSteps: steps do not end at the target text");
  return steps;
}

/**
 * Pure function. True when two texts hold the same words and differ only in tabs, spaces and line breaks:
 * the code just moves around. Words on a commented line (a space after the leading tabs) count as different
 * words, because toggling a comment changes the meaning.
 *
 * @param {string} from - Old text
 * @param {string} to - New text
 * @returns {boolean}
 *
 * @example onlyMoves("cube\n\tcolor red", "cube\tcolor red") // true
 * @example onlyMoves("x 3\ty 2", "x 3\t\ty 2") // true
 * @example onlyMoves("cube\n\tsize 2", "cube\n\t size 2") // false
 * @example onlyMoves("a b", "a c") // false
 */
export function onlyMoves(from, to) {
  const words = (text) =>
    text
      .split("\n")
      .flatMap((line) => {
        const mark = /^\t* /.test(line) ? "#" : "";
        return line.split(/[\t ]+/).filter(Boolean).map((word) => mark + word);
      })
      .sort();
  return JSON.stringify(words(from)) === JSON.stringify(words(to));
}

/**
 * Pure function. The animation actually used: "edit" and "type" become "retype" when the two texts share
 * no line, and "move" does when they share no word (nothing would carry over, so erasing and writing from
 * scratch reads better than a crossfade). "edit" and "type" become "move" when the code only moves around.
 *
 * @param {string} mode - Requested mode: edit | type | retype | move | snap
 * @param {string} from - Old text
 * @param {string} to - New text
 * @returns {string}
 *
 * @example effectiveMode("edit", "hello world", "name Bob Smith") // "retype"
 * @example effectiveMode("edit", "person\n\tage 24", "people\n\t\tage 24") // "edit"
 * @example effectiveMode("edit", "server\n\thost a\n\tport 1", "server\thost a\tport 1") // "move"
 * @example effectiveMode("move", "bob\n\tage 24", "cube\n\tcolor red") // "retype"
 * @example effectiveMode("move", "cube\n\tcolor red", "cube\tcolor red") // "move"
 */
export function effectiveMode(mode, from, to) {
  if (!from.trim() || !to.trim()) return mode;
  if (mode === "move") {
    const words = new Set(from.split(/\s+/));
    return to.split(/\s+/).some((word) => word && words.has(word)) ? mode : "retype";
  }
  if (mode !== "edit" && mode !== "type") return mode;
  if (onlyMoves(from, to)) return "move";
  const shared = alignLines(from.split("\n"), to.split("\n")).some((op) => op.op === "keep" || op.op === "change");
  return shared ? mode : "retype";
}
