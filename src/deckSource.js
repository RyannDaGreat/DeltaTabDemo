import builtIn from "./deck.dtab?raw";

/** The deck text built into the app (src/deck.dtab at build time). */
export const BUILT_IN_DECK = builtIn;

const listeners = new Set();

/**
 * Command (registers `fn`). While the dev server runs, calls fn(text) whenever src/deck.dtab changes on disk,
 * instead of reloading the app (Vite hot update accepted here, so open slides and the playground stay put).
 *
 * @param {(text: string) => void} fn - Receives the file's new text
 * @returns {() => void} Unsubscribe
 */
export function onDeckFileChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (import.meta.hot) import.meta.hot.accept("./deck.dtab?raw", (mod) => listeners.forEach((fn) => fn(mod.default)));
