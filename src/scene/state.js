import { Color } from "three";

/*
 * SEMANTIC BINDING: scene-schema
 * Parsed dtab -> scene description. Every top-level dictionary is a cube.
 * Keys: position x y z, rotation x y z (degrees), size x y z, color, wireframe, click (JavaScript),
 * label (text floating above the cube; multiline strings keep their lines and tabs).
 * A top-level `background` string picks the environment.
 */

export const BACKGROUNDS = ["studio", "sky", "night"];
const DEFAULT_CUBE = { position: [0, 0, 0], rotation: [0, 0, 0], size: [1, 1, 1], color: "#ffffff", wireframe: false, click: null, label: null };
const AXES = ["x", "y", "z"];

/**
 * Pure function. Reads an {x, y, z} dictionary of number strings into a vector, falling back per axis.
 *
 * @param {any} value - Parsed dtab value
 * @param {number[]} fallback - [x, y, z]
 * @param {string} where - Path for error messages
 * @param {string[]} errors - Collects messages (mutated: the one output channel for problems)
 * @returns {number[]}
 *
 * @example vec3({x: "2", z: "-1"}, [0, 0, 0], "cube.position", []) // [2, 0, -1]
 * @example ((e) => (vec3({x: "two"}, [0, 0, 0], "cube.position", e), e))([]) // ['cube.position.x: "two" is not a number']
 */
export function vec3(value, fallback, where, errors) {
  if (value === undefined) return fallback;
  if (typeof value === "string") {
    errors.push(`${where}: needs x, y, z under it`);
    return fallback;
  }
  return AXES.map((axis, i) => {
    const raw = value[axis];
    if (raw === undefined) return fallback[i];
    const n = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
    if (!Number.isFinite(n)) {
      errors.push(`${where}.${axis}: ${JSON.stringify(raw)} is not a number`);
      return fallback[i];
    }
    return n;
  });
}

/**
 * Pure function. CSS color name or hex -> "#rrggbb", or null if three.js does not know it.
 *
 * @example cssColor("red") // "#ff0000"
 * @example cssColor("#0f0") // "#00ff00"
 * @example cssColor("blurple") // null
 */
export function cssColor(name) {
  const lower = String(name).trim().toLowerCase();
  if (lower in Color.NAMES) return "#" + new Color(Color.NAMES[lower]).getHexString();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(lower)) return "#" + new Color(lower).getHexString();
  return null;
}

/**
 * Pure function. Scene description from parsed dtab data.
 *
 * @param {object|null} data - Output of dtab.parse
 * @returns {{cubes: object[], background: string, errors: string[]}}
 *
 * @example sceneFromData({cube: {color: "red", position: {x: "1"}}}).cubes[0]
 * // {name: "cube", position: [1, 0, 0], rotation: [0, 0, 0], size: [1, 1, 1], color: "#ff0000", wireframe: false, click: null, label: null}
 * @example sceneFromData({cube: {label: "color\tsize\ntomato\t1"}}).cubes[0].label // "color\tsize\ntomato\t1"
 * @example sceneFromData({name: "Bob", background: "sky"}) // {cubes: [], background: "sky", errors: []}
 */
export function sceneFromData(data) {
  const errors = [];
  const cubes = [];
  let background = "studio";
  if (!data || typeof data !== "object" || Array.isArray(data)) return { cubes, background, errors };
  for (const [name, value] of Object.entries(data)) {
    if (name === "background") {
      if (BACKGROUNDS.includes(value)) background = value;
      else errors.push(`background: "${value}" is not one of ${BACKGROUNDS.join(", ")}`);
      continue;
    }
    if (typeof value !== "object" || Array.isArray(value)) continue;
    let color = DEFAULT_CUBE.color;
    if (value.color !== undefined) {
      color = cssColor(value.color) ?? color;
      if (!cssColor(value.color)) errors.push(`${name}.color: "${value.color}" is not a color`);
    }
    const wire = value.wireframe;
    if (wire !== undefined && wire !== "true" && wire !== "false") errors.push(`${name}.wireframe: must be true or false`);
    cubes.push({
      name,
      position: vec3(value.position, DEFAULT_CUBE.position, `${name}.position`, errors),
      rotation: vec3(value.rotation, DEFAULT_CUBE.rotation, `${name}.rotation`, errors),
      size: vec3(value.size, DEFAULT_CUBE.size, `${name}.size`, errors),
      color,
      wireframe: wire === "true",
      click: typeof value.click === "string" ? value.click : null,
      label: typeof value.label === "string" ? value.label : null,
    });
  }
  return { cubes, background, errors };
}

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/**
 * Pure function. Color between two hex colors, mixed in linear light (three.js stores colors linear), so the
 * middle of black and white is lighter than #808080.
 *
 * @example lerpColor("#000000", "#ffffff", 0.5) // "#bcbcbc"
 */
export function lerpColor(a, b, t) {
  const ca = new Color(a), cb = new Color(b);
  return "#" + new Color(lerp(ca.r, cb.r, t), lerp(ca.g, cb.g, t), lerp(ca.b, cb.b, t)).getHexString();
}

/**
 * Pure function. Smooth ease in/out of a 0..1 progress.
 *
 * @example easeInOut(0) // 0
 * @example easeInOut(0.5) // 0.5
 * @example easeInOut(1) // 1
 */
export function easeInOut(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * Pure function. Cubes partway between two scenes. Cubes that appear grow from size 0;
 * cubes that disappear shrink to size 0 (and are gone at t = 1). Discrete fields switch at t > 0.
 *
 * @param {object[]} from - Cubes at t = 0
 * @param {object[]} to - Cubes at t = 1
 * @param {number} t - Progress 0..1 (already eased)
 * @returns {object[]}
 *
 * @example blendCubes([], [{name: "a", position: [0,0,0], rotation: [0,0,0], size: [2,2,2], color: "#ffffff", wireframe: false, click: null}], 0.5)[0].size
 * // [1, 1, 1]
 */
export function blendCubes(from, to, t) {
  const byName = new Map(from.map((c) => [c.name, c]));
  const out = to.map((target) => {
    const start = byName.get(target.name) ?? { ...target, size: [0, 0, 0] };
    return {
      ...target,
      position: lerp3(start.position, target.position, t),
      rotation: lerp3(start.rotation, target.rotation, t),
      size: lerp3(start.size, target.size, t),
      color: lerpColor(start.color, target.color, t),
    };
  });
  if (t < 1) {
    const kept = new Set(to.map((c) => c.name));
    for (const gone of from) if (!kept.has(gone.name)) out.push({ ...gone, size: lerp3(gone.size, [0, 0, 0], t) });
  }
  return out;
}
