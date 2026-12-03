<!--
  AnimatedCode: a code pane that animates from its previous text to its new text.
  mode "move": tokens slide to their new places (shiki-magic-move).
  mode "type": characters are backspaced and typed, with a caret.
  The text block is centered and scaled to fit the pane (CSS transform, so magic move's measurements stay valid).
  onsettle(code) fires when the new text is "logically in place": at once for move, after the last keystroke for type.
-->
<script>
  import { onMount } from "svelte";
  import { MagicMoveRenderer } from "shiki-magic-move/renderer";
  import { toKeyedTokens, syncTokenKeys } from "shiki-magic-move/core";
  import "shiki-magic-move/dist/style.css";
  import { getHighlighter } from "./highlighter.js";
  import { THEME, COLORS } from "./theme.js";
  import { markWhitespace, insertCaret, recolorJsonContainerKeys } from "./tokens.js";
  import { typingFrames } from "./typing.js";
  import { editSteps } from "./steps.js";
  import { textExtent, fitScale } from "./fit.js";

  let {
    code = "",
    lang = "dtab",
    mode = "move",
    showTabs = false,
    showSpaces = false,
    durationMs = 500,
    typeCharsPerSecond = 40,
    maxTypeMs = 2500,
    stepIntervalMs = 420,
    maxSequenceMs = 2600,
    maxScale = 2.4,
    fill = 0.86,
    dim = false,
    layoutCode = null, // optional final text of the whole slide; layout is anchored to it (used by the JSON pane)
    onsettle = () => {},
  } = $props();

  const TAB_SIZE = 4;
  const TAB_GLYPH = "→";
  const SPACE_GLYPH = "·";
  const DELAY_MOVE = 0.45; // moves start once leaving tokens have mostly faded (fraction of duration)
  const DELAY_ENTER = 0.8; // new tokens fade in after the moves have landed
  const STEP_MORPH_SHARE = 0.6; // a step's morph is shorter than the step: magic move delays its enter fade by 0.7 of the duration

  let paneW = $state(0);
  let paneH = $state(0);
  let cell = $state({ charW: 12, lineH: 30 });
  let scale = $state(1);
  // Layout is decided once per transition, so only edited tokens move while it plays:
  let fitExtent = $state({ cols: 1, lines: 1 }); // box the scale must fit (covers start, end and layoutCode)
  let centerExtent = $state({ cols: 1, lines: 1 }); // box that is centered (the end state, or layoutCode)
  let offset = $derived({
    x: (paneW - centerExtent.cols * cell.charW * scale) / 2,
    y: (paneH - centerExtent.lines * cell.lineH * scale) / 2,
  });
  let preEl;
  let probeEl;
  let renderer;
  let highlighter;
  let shown = toKeyedTokens("", []); // tokens currently on screen (before whitespace marking)
  let generation = 0;
  let pendingTarget = null; // target of a typing transition still in progress

  /**
   * Query (reads the highlighter). Keyed tokens for a text.
   */
  function keyed(text) {
    const result = highlighter.codeToTokens(text, { lang, theme: THEME.name });
    return { ...toKeyedTokens(text, result.tokens, lang), bg: "transparent", fg: result.fg };
  }

  /**
   * Pure function. Display tokens: JSON key recoloring, optional caret, whitespace marking.
   */
  function decorate(info, caret) {
    let tokens = info.tokens;
    if (lang === "json") tokens = recolorJsonContainerKeys(tokens, COLORS.keyLeaf, COLORS.keyObject);
    if (caret !== undefined) tokens = insertCaret(tokens, caret);
    return { ...info, tokens: markWhitespace(tokens, TAB_SIZE, TAB_GLYPH, SPACE_GLYPH) };
  }

  function measureCell() {
    const rect = probeEl.getBoundingClientRect();
    cell = { charW: rect.width / probeEl.textContent.length, lineH: rect.height };
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const extentOf = (...texts) => {
    const all = texts.filter((t) => t !== null).map((t) => textExtent(t, TAB_SIZE));
    return { cols: Math.max(...all.map((e) => e.cols)), lines: Math.max(...all.map((e) => e.lines)) };
  };

  /** Command (sets layout state). Fixes the scale and anchor for a transition from `from` to `target`. */
  function layoutFor(from, target) {
    fitExtent = extentOf(from, target, layoutCode);
    centerExtent = extentOf(target, layoutCode);
  }

  /**
   * Command (renders a morph into the pane, updates `shown`). Morphs to `text` over `ms`.
   * enhanceMatching is off: it pairs equal tokens anywhere in the text, which sends words flying across the pane.
   */
  function morph(text, ms) {
    const { to } = syncTokenKeys(shown, keyed(text), { enhanceMatching: false });
    shown = to;
    renderer.options.duration = ms;
    renderer.options.globalScale = scale;
    renderer.setCssVariables();
    renderer.render(decorate(to));
  }

  /**
   * Command (renders typing frames). Types from `shown` to `text` within `ms`, driven by elapsed time.
   * Resolves false if a newer transition took over.
   */
  function typeTo(text, ms, gen) {
    const frames = typingFrames(shown.code, text);
    const start = performance.now();
    let lastIndex = -1;
    return new Promise((resolve) => {
      const step = (now) => {
        if (gen !== generation) return resolve(false);
        const index = Math.floor(((now - start) / ms) * frames.length);
        if (index < frames.length - 1) {
          if (index !== lastIndex && index >= 0) renderer.replace(decorate(keyed(frames[index].text), frames[index].caret));
          lastIndex = index;
          return requestAnimationFrame(step);
        }
        shown = keyed(text);
        renderer.replace(decorate(shown));
        resolve(true);
      };
      requestAnimationFrame(step);
    });
  }

  /**
   * Command (renders into the pane, updates `shown`, calls onsettle). Animates from `shown` to `target`.
   *   move: one morph of the whole text.
   *   edit: editSteps (one line per step, top to bottom), each a short morph; onsettle fires per step.
   *   type: the same steps, each typed out with a caret.
   * A newer call interrupts an older one: the older one snaps to its end first, so nothing restarts from stale text.
   */
  async function transition(target) {
    const gen = ++generation;
    if (pendingTarget !== null) {
      shown = keyed(pendingTarget);
      renderer.replace(decorate(shown));
      onsettle(pendingTarget);
      pendingTarget = null;
    }
    if (!renderer || target === shown.code) {
      shown = keyed(target);
      renderer?.replace(decorate(shown));
      layoutFor(target, target);
      onsettle(target);
      return;
    }
    if (mode === "move") {
      layoutFor(target, target);
      onsettle(target);
      morph(target, durationMs);
      return;
    }
    const steps = editSteps(shown.code, target);
    layoutFor(shown.code, target);
    pendingTarget = target;
    const stepMs = Math.min(stepIntervalMs, maxSequenceMs / steps.length);
    const typedChars = steps.reduce((n, text, i) => n + typingFrames(i ? steps[i - 1] : shown.code, text).length, 0);
    const msPerChar = Math.min(1000 / typeCharsPerSecond, maxTypeMs / Math.max(1, typedChars));
    for (const text of steps) {
      if (mode === "type") {
        const ok = await typeTo(text, typingFrames(shown.code, text).length * msPerChar, gen);
        if (!ok) return;
        onsettle(text);
      } else {
        morph(text, stepMs * STEP_MORPH_SHARE);
        onsettle(text);
        await wait(stepMs);
        if (gen !== generation) return;
      }
    }
    pendingTarget = null;
  }

  onMount(() => {
    let alive = true;
    getHighlighter().then((h) => {
      if (!alive) return;
      highlighter = h;
      measureCell();
      renderer = new MagicMoveRenderer(preEl, { duration: durationMs, animateContainer: true, containerStyle: false, stagger: 0, delayMove: DELAY_MOVE, delayEnter: DELAY_ENTER });
      shown = keyed("");
      transition(code);
    });
    document.fonts?.ready.then(() => alive && probeEl && measureCell());
    return () => (alive = false);
  });

  $effect(() => {
    const target = code;
    if (highlighter) transition(target);
  });

  $effect(() => {
    scale = fitScale(fitExtent, cell, { w: paneW, h: paneH }, fill, maxScale);
  });
</script>

<div
  class="pane"
  bind:clientWidth={paneW}
  bind:clientHeight={paneH}
  style:--ws-tab-color={showTabs ? COLORS.tabGlyphShown : "transparent"}
  style:--ws-space-color={showSpaces ? COLORS.spaceGlyphShown : "transparent"}
  style:--anim-ms={durationMs + "ms"}
>
  <div class="stage" class:dim style:transform={`translate(${offset.x}px, ${offset.y}px) scale(${scale})`}>
    <pre class="shiki-magic-move-container code" bind:this={preEl}></pre>
  </div>
  <span class="code probe" bind:this={probeEl} aria-hidden="true">MMMMMMMMMMMMMMMMMMMM</span>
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
  pre :global(.ws-tab) {
    color: var(--ws-tab-color) !important;
    transition: color var(--anim-ms) ease;
  }
  pre :global(.ws-space) {
    color: var(--ws-space-color) !important;
    transition: color var(--anim-ms) ease;
  }
  pre :global(.caret) {
    width: 0;
    height: calc(var(--code-font-size) * var(--code-line-height));
    vertical-align: top;
    box-shadow: 0 0 0 1px var(--caret-color);
    animation: none;
  }
</style>
