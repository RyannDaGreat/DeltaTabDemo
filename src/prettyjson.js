/**
 * Pure function. One-line JSON with a space after ':' and ','.
 *
 * @example inlineJson({a: "1", b: ["x"]}) // '{"a": "1", "b": ["x"]}'
 * @example inlineJson({}) // "{}"
 */
export function inlineJson(value) {
  if (Array.isArray(value)) return "[" + value.map(inlineJson).join(", ") + "]";
  if (value && typeof value === "object") return "{" + Object.entries(value).map(([k, v]) => JSON.stringify(k) + ": " + inlineJson(v)).join(", ") + "}";
  return JSON.stringify(value);
}

/**
 * Pure function. Pretty JSON that keeps a container on one line when it fits in `width` columns
 * (like Prettier's printWidth). The top level always expands. width = 0 expands everything (JSON.stringify(v, null, 2)).
 *
 * @param {any} value - JSON value
 * @param {number} width - Line width budget in columns
 * @returns {string}
 *
 * @example prettyJson({cube: {position: {x: "1", y: ".5"}}}, 40)
 * // '{\n  "cube": {\n    "position": {"x": "1", "y": ".5"}\n  }\n}'
 * @example prettyJson({a: {b: "c"}}, 0) === JSON.stringify({a: {b: "c"}}, null, 2) // true
 */
export function prettyJson(value, width) {
  const render = (v, indent, prefixLen, top) => {
    const isContainer = v && typeof v === "object";
    const empty = isContainer && Object.keys(v).length === 0;
    if (!isContainer || empty) return inlineJson(v);
    const one = inlineJson(v);
    if (!top && width > 0 && indent.length + prefixLen + one.length <= width) return one;
    const inner = indent + "  ";
    const lines = Array.isArray(v)
      ? v.map((item) => inner + render(item, inner, 0, false))
      : Object.entries(v).map(([k, item]) => {
          const prefix = JSON.stringify(k) + ": ";
          return inner + prefix + render(item, inner, prefix.length, false);
        });
    const [open, close] = Array.isArray(v) ? ["[", "]"] : ["{", "}"];
    return open + "\n" + lines.join(",\n") + "\n" + indent + close;
  };
  return render(value, "", 0, true);
}
