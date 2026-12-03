import { diffChars } from "diff";

const INDENT_ONLY_SCORE = 0.95; // same line, different indentation: almost a keep
const PATH_ONLY_SCORE = 0.9; // same text, with keys added or removed in front (vertical <-> horizontal)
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
 * 0.9 when one line is the other with keys typed in front (its text after the leading tabs ends the other
 * after a tab), else similarity if at least 0.5, else -Infinity (never pair them).
 *
 * @example pairScore("\tage 24", "\t\tage 24") // 0.95
 * @example pairScore("\t\t\ty 1.5", "scene\tcamera\tposition\ty 1.5") // 0.9
 * @example pairScore("\tname Bob", "\tbob") // -Infinity
 */
export function pairScore(a, b) {
  if (a === b) return 1;
  const textA = a.replace(/^\t+/, ""), textB = b.replace(/^\t+/, "");
  if (textA === textB) return INDENT_ONLY_SCORE;
  if (textA && textB && (textB.endsWith("\t" + textA) || textA.endsWith("\t" + textB))) return PATH_ONLY_SCORE;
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
 * @param {boolean} [deletionsLast=false] - Change and insert first, delete last (lines that a rewrite makes
 *   redundant go after it, e.g. three horizontal lines folded into one)
 * @returns {string[]} Intermediate texts, ending with `to` ([] if equal)
 *
 * @example editSteps("cube", " note\ncube", true) // ["\ncube", " note\ncube"]
 * @example editSteps("person\n\tname Bob\n\tage 24", "people\n\tbob\n\t\tage 24\n\t\tcity Boston")
 * // ["person\n\tage 24", "people\n\tage 24", "people\n\tbob\n\tage 24", "people\n\tbob\n\t\tage 24", "people\n\tbob\n\t\tage 24\n\t\tcity Boston"]
 * @example editSteps("a", "a") // []
 * @example editSteps("a 1\na 2", "a\t1 2", false, true) // ["a 1\na\t1 2", "a\t1 2"]
 * @example editSteps("people\n\tbob\n\t\tage 24\n\tbob", "bob\n\tage 24\nbob\n\tage 25", true)
 * // ["\tbob\n\t\tage 24\n\tbob", "bob\n\tage 24\nbob", "bob\n\tage 24\nbob\n", "bob\n\tage 24\nbob\n\tage 25"]
 */
export function editSteps(from, to, openLines = false, deletionsLast = false) {
  if (from === to) return [];
  const a = from.split("\n"), b = to.split("\n");
  const ops = alignLines(a, b);
  // state[i]: false = op i not applied yet, "open" = its new line is open but empty, true = applied.
  const state = ops.map(() => false);
  const render = () =>
    ops
      .flatMap((op, i) => {
        if (op.op === "keep") return [a[op.a]];
        if (op.op === "delete") return state[i] ? [] : [a[op.a]];
        if (op.op === "change") return [state[i] ? b[op.b] : a[op.a]];
        return state[i] === "open" ? [""] : state[i] ? [b[op.b]] : [];
      })
      .join("\n");
  const steps = [];
  const push = (merge) => {
    if (merge) steps[steps.length - 1] = render();
    else steps.push(render());
  };
  // Deletions, top to bottom; a run of deleted lines (nothing kept or changed between) is one step.
  const deletions = () => {
    let lastWasDelete = false;
    ops.forEach((op, i) => {
      if (op.op === "insert") return;
      if (op.op !== "delete") return void (lastWasDelete = false);
      state[i] = true;
      push(lastWasDelete);
      lastWasDelete = true;
    });
  };
  // Changes and insertions (those of `kinds`), top to bottom, one line per step; a run of reindents is one step.
  const rewrites = (kinds) => {
    let lastWasReindent = false;
    ops.forEach((op, i) => {
      if (!kinds.includes(op.op)) return;
      if (op.op === "change" && reindentOnly(a[op.a], b[op.b])) {
        state[i] = true;
        push(lastWasReindent);
        lastWasReindent = true;
        return;
      }
      lastWasReindent = false;
      if (op.op === "insert" && openLines && b[op.b] !== "") {
        state[i] = "open";
        push(false);
      }
      state[i] = true;
      push(false);
    });
  };
  if (deletionsLast) {
    rewrites(["change", "insert"]);
    deletions();
  } else {
    deletions();
    rewrites(["change", "insert"]);
  }
  if (steps.at(-1) !== to) throw new Error("editSteps: steps do not end at the target text");
  return steps;
}

/**
 * Pure function. The steps of the opposite edit (to -> from), played backwards. Where the forward order breaks
 * the meaning midway (vertical to horizontal: a path typed in front of a leaf turns the indented lines below it
 * into multiline text), the mirror often keeps it, because the opposite edit builds structure before using it.
 *
 * @param {string} from - Old text
 * @param {string} to - New text
 * @returns {string[]} Intermediate texts, ending with `to` ([] if equal)
 *
 * @example mirroredSteps("scene\n\tfov 60", "scene\tfov 60") // ["scene\nscene\tfov 60", "\nscene\tfov 60", "scene\tfov 60"]
 */
export function mirroredSteps(from, to) {
  if (from === to) return [];
  return [...editSteps(to, from, true)].reverse().slice(1).concat(to);
}

/**
 * Pure function (when `meaning` is). How many steps mean something other than both ends: an error, or data
 * neither text has. Compares edit plans.
 *
 * @param {string[]} steps - Intermediate texts
 * @param {string} from - Old text
 * @param {string} to - New text
 * @param {(text: string) => string|null} meaning - Canonical meaning of a text, null for an error
 * @returns {number}
 *
 * @example brokenSteps(["ab", "x", "abc"], "a", "abc", (t) => t.startsWith("a") ? "A" : null) // 1
 */
export function brokenSteps(steps, from, to, meaning) {
  const ends = [meaning(from), meaning(to)];
  return steps.filter((text) => {
    const m = meaning(text);
    return m === null || !ends.includes(m);
  }).length;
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
 * Pure function. The animation actually used: "edit", "type" and "restructure" become "retype" when the two texts share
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
 * @example effectiveMode("restructure", "scene\n\tfov 60", "scene\tfov 60\nscene\tfar 9") // "restructure"
 */
export function effectiveMode(mode, from, to) {
  if (!from.trim() || !to.trim()) return mode;
  if (mode === "move") {
    const words = new Set(from.split(/\s+/));
    return to.split(/\s+/).some((word) => word && words.has(word)) ? mode : "retype";
  }
  if (mode !== "edit" && mode !== "type" && mode !== "restructure") return mode;
  if (onlyMoves(from, to)) return "move";
  const shared = alignLines(from.split("\n"), to.split("\n")).some((op) => op.op === "keep" || op.op === "change");
  return shared ? mode : "retype";
}
