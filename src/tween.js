import { easeInOut } from "./scene/state.js";

/**
 * Command (calls `set` every animation frame). Eases a number from `from` to `to` over `ms`.
 *
 * @param {number} from - Start value
 * @param {number} to - End value
 * @param {number} ms - Duration
 * @param {(value: number) => void} set - Receives each value, ending with `to`
 */
export function tween(from, to, ms, set) {
  const start = performance.now();
  const step = (now) => {
    const t = easeInOut((now - start) / ms);
    set(from + (to - from) * t);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
