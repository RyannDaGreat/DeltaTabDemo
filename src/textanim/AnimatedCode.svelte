<!--
  AnimatedCode: a code pane that animates from its previous text to its new text, like an editor.
  The text is anchored at the top left and drawn at an authored zoom, so it never wanders while it changes.
  A zoom change never happens during an edit: zooming out comes before it, zooming in after it.
  When the text is taller than the pane, it scrolls to keep the changed line in view.

  mode "edit":   editSteps, one line per step, top to bottom; each step a short token morph (shiki-magic-move).
  mode "type":   the same steps, each typed out with a caret.
  mode "retype": typewriter-erase everything, then type the new text from scratch (for unrelated texts).
  mode "move":   one morph of the whole text (when the point is that the same tokens rearrange).
  mode "snap":   no animation (jumps from the slide overview).
  onsettle(text) fires whenever an intermediate or final text is in place, so other panes can follow step by step.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { MagicMoveRenderer } from "shiki-magic-move/renderer";
  import { toKeyedTokens, syncTokenKeys } from "shiki-magic-move/core";
  import "shiki-magic-move/dist/style.css";
  import { getHighlighter } from "./highlighter.js";
  import { THEME, COLORS } from "./theme.js";
  import { markWhitespace, insertCaret, recolorJsonContainerKeys } from "./tokens.js";
  import { typingFrames } from "./typing.js";
  import { editSteps, effectiveMode } from "./steps.js";
  import { firstChangedLine, followScroll } from "./fit.js";

  let {
    code = "",
    lang = "dtab",
    mode = "edit",
    zoom = 1.6,
    showTabs = false,
    showSpaces = false,
    durationMs = 500,
    typeCharsPerSecond = 40,
    maxTypeMs = 2500,
    maxEraseMs = 700,
    stepIntervalMs = 420,
    maxSequenceMs = 2600,
    dim = false,
    onsettle = () => {},
  } = $props();

  const TAB_SIZE = 4;
  const TAB_GLYPH = "→";
  const SPACE_GLYPH = "·";
  const PAD_LEFT_PX = 56; // same as --code-pad-left in styles.css (the playground editor uses it)
  const PAD_TOP_PX = 64; // clear of the pane label; same as --code-pad-top in styles.css
  const PAD_BOTTOM_PX = 40;
  const DELAY_MOVE = 0.45; // moves start once leaving tokens have mostly faded (fraction of duration)
  const DELAY_ENTER = 0.8; // new tokens fade in after the moves have landed
  const STEP_MORPH_SHARE = 0.6; // a step's morph is shorter than the step, so it lands before the next one

  let paneH = $state(0);
  let cellLineH = $state(30);
  let appliedZoom = $state(zoom); // follows `zoom`, but only once the text has settled
  let scroll = $state(0);
  let busy = $state(false); // true while a transition plays (data-busy, so tests can wait for it)
  let preEl;
  let probeEl;
  let renderer;
  let highlighter;
  let shown = toKeyedTokens("", []); // tokens currently on screen (before whitespace marking)
  let generation = 0;
  let pendingTarget = null; // target of a transition still in progress

  /** Query (reads the highlighter). Keyed tokens for a text. */
  function keyed(text) {
    const result = highlighter.codeToTokens(text, { lang, theme: THEME.name });
    return { ...toKeyedTokens(text, result.tokens, lang), bg: "transparent", fg: result.fg };
  }

  /** Pure function. Display tokens: JSON key recoloring, optional caret, whitespace marking. */
  function decorate(info, caret) {
    let tokens = info.tokens;
    if (lang === "json") tokens = recolorJsonContainerKeys(tokens, COLORS.keyLeaf, COLORS.keyObject);
    if (caret !== undefined) tokens = insertCaret(tokens, caret);
    return { ...info, tokens: markWhitespace(tokens, TAB_SIZE, TAB_GLYPH, SPACE_GLYPH).map(classToStyle) };
  }

  /**
   * Pure function. Whitespace tokens get their color as an inline CSS variable instead of a class:
   * magic move sets `el.className` after starting a move, which drops its move class, so classed tokens jump.
   */
  function classToStyle(token) {
    if (token.htmlClass !== "ws-tab" && token.htmlClass !== "ws-space") return token;
    const { htmlClass, ...rest } = token;
    return { ...rest, htmlStyle: { color: `var(--${htmlClass}-color)` } };
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Command (sets scroll). Scrolls so the first line that differs between `from` and `to` is visible. */
  function follow(from, to, z) {
    const visible = paneH - PAD_TOP_PX - PAD_BOTTOM_PX;
    scroll = followScroll(firstChangedLine(from, to), to.split("\n").length, cellLineH * z, visible);
  }

  /** Command (renders, updates `shown`). Shows `text` at once. */
  function show(text, caret) {
    const next = keyed(text);
    renderer.replace(decorate(next, caret));
    if (caret === undefined) shown = next;
  }

  /**
   * Command (renders a morph, updates `shown`). Morphs to `text` over `ms`.
   * enhanceMatching is off: it pairs equal tokens anywhere in the text, which sends words flying across the pane.
   */
  function morph(text, ms) {
    follow(shown.code, text, appliedZoom);
    const { to } = syncTokenKeys(shown, keyed(text), { enhanceMatching: false });
    shown = to;
    renderer.options.duration = ms;
    renderer.options.globalScale = appliedZoom;
    renderer.setCssVariables();
    renderer.render(decorate(to));
  }

  const lineCount = (text) => text.split("\n").length;

  /** Command (renders typing frames). Types from `shown` to `text` within `ms`. Resolves false if interrupted. */
  function typeTo(text, ms, gen) {
    const frames = typingFrames(shown.code, text);
    if (!frames.length) return Promise.resolve(true);
    follow(shown.code, text, appliedZoom);
    const start = performance.now();
    let lastIndex = -1;
    return new Promise((resolve) => {
      const step = (now) => {
        if (gen !== generation) return resolve(false);
        const index = Math.floor(((now - start) / ms) * frames.length);
        if (index < frames.length - 1) {
          if (index !== lastIndex && index >= 0) show(frames[index].text, frames[index].caret);
          lastIndex = index;
          return requestAnimationFrame(step);
        }
        show(text);
        resolve(true);
      };
      requestAnimationFrame(step);
    });
  }

  /**
   * Command (renders into the pane, updates `shown`, calls onsettle). Animates from `shown` to `target`.
   * A newer call interrupts an older one: the older one snaps to its end first, so nothing restarts from stale text.
   */
  async function transition(target) {
    const gen = ++generation;
    if (pendingTarget !== null) {
      show(pendingTarget);
      onsettle(pendingTarget);
      pendingTarget = null;
    }
    busy = true;
    if (zoom < appliedZoom) {
      // Zoom out before the edit so growing text never runs off the pane; zooming in waits until after.
      appliedZoom = zoom;
      await wait(durationMs); // magic move measures positions, so the scale must have settled first
      if (gen !== generation) return;
    }
    if (target !== shown.code) {
      pendingTarget = target;
      const how = effectiveMode(mode, shown.code, target);
      if (how === "snap") {
        show(target);
        onsettle(target);
      } else if (how === "move") {
        morph(target, durationMs);
        onsettle(target);
        await wait(durationMs);
      } else if (how === "retype") {
        const eraseMs = Math.min(maxEraseMs, shown.code.length * (500 / typeCharsPerSecond));
        if (!(await typeTo("", eraseMs, gen))) return;
        onsettle(target); // panes that follow (the JSON) write their new text while this one types
        if (!(await typeTo(target, Math.min(maxTypeMs, target.length * (1000 / typeCharsPerSecond)), gen))) return;
        onsettle(target);
      } else {
        const steps = editSteps(shown.code, target, how === "type");
        const before = (i) => (i ? steps[i - 1] : shown.code);
        // A step that rewrites one line in place is typed (backspace, then type), as a person would; others glide.
        const typed = steps.map((text, i) => how === "type" || lineCount(text) === lineCount(before(i)));
        const stepMs = Math.min(stepIntervalMs, maxSequenceMs / steps.length);
        const typedChars = steps.reduce((n, text, i) => n + (typed[i] ? typingFrames(before(i), text).length : 0), 0);
        const msPerChar = Math.min(1000 / typeCharsPerSecond, maxTypeMs / Math.max(1, typedChars));
        for (const [i, text] of steps.entries()) {
          if (typed[i]) {
            if (!(await typeTo(text, typingFrames(shown.code, text).length * msPerChar, gen))) return;
          } else {
            morph(text, stepMs * STEP_MORPH_SHARE);
            await wait(stepMs);
          }
          if (gen !== generation) return;
          onsettle(text);
        }
      }
      if (gen !== generation) return;
      pendingTarget = null;
    } else {
      onsettle(target);
    }
    appliedZoom = zoom;
    follow(target, target, zoom);
    busy = false;
  }

  onMount(() => {
    let alive = true;
    getHighlighter().then((h) => {
      if (!alive) return;
      highlighter = h;
      cellLineH = probeEl.getBoundingClientRect().height;
      renderer = new MagicMoveRenderer(preEl, { duration: durationMs, animateContainer: true, containerStyle: false, stagger: 0, delayLeave: 0, delayMove: DELAY_MOVE, delayEnter: DELAY_ENTER });
      show(code); // first paint is instant: a reload must not replay the slide
      appliedZoom = zoom;
      onsettle(code);
    });
    return () => (alive = false);
  });

  // Only `code` and `zoom` start a transition. untrack: whatever transition reads (mode, pane size, ...) must not
  // re-run this effect, or a second call would snap the running animation to its end.
  $effect(() => {
    const target = code;
    void zoom; // a zoom-only change also goes through transition, which applies it after any text change
    untrack(() => highlighter && transition(target));
  });
</script>

<div
  class="pane"
  bind:clientHeight={paneH}
  data-busy={busy}
  style:--ws-tab-color={showTabs ? COLORS.tabGlyphShown : "transparent"}
  style:--ws-space-color={showSpaces ? COLORS.spaceGlyphShown : "transparent"}
  style:--anim-ms={durationMs + "ms"}
  style:--leave-share={DELAY_MOVE}
  style:--enter-share={1 - DELAY_ENTER + 0.3}
>
  <div class="stage" class:dim style:transform={`translate(${PAD_LEFT_PX}px, ${PAD_TOP_PX - scroll}px) scale(${appliedZoom})`}>
    <pre class="shiki-magic-move-container code" bind:this={preEl}></pre>
  </div>
  <span class="code probe" bind:this={probeEl} aria-hidden="true">M</span>
</div>

<style>
  .pane {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .stage {
    position: absolute;
    left: 0;
    top: 0;
    transform-origin: 0 0;
    transition: transform var(--anim-ms) ease, opacity var(--anim-ms) ease;
  }
  .stage.dim {
    opacity: var(--dim-opacity);
  }
  .code {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--code-font-size);
    line-height: var(--code-line-height);
    color: var(--fg);
  }
  .probe {
    position: absolute;
    visibility: hidden;
    white-space: pre;
  }
  /* Leaving tokens are gone before moving tokens arrive, so nothing is drawn on top of anything else. */
  pre :global(.shiki-magic-move-leave-active) {
    transition-duration: calc(var(--smm-duration) * var(--leave-share));
  }
  pre :global(.shiki-magic-move-enter-active) {
    transition-duration: calc(var(--smm-duration) * var(--enter-share));
  }
  pre :global(.caret) {
    width: 0;
    height: calc(var(--code-font-size) * var(--code-line-height));
    vertical-align: top;
    box-shadow: 0 0 0 1px var(--caret-color);
  }
</style>
