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
    maxScale = 2.4,
    fill = 0.86,
    dim = false,
    onsettle = () => {},
  } = $props();

  const TAB_SIZE = 4;
  const TAB_GLYPH = "→";
  const SPACE_GLYPH = "·";

  let paneW = $state(0);
  let paneH = $state(0);
  let cell = $state({ charW: 12, lineH: 30 });
  let scale = $state(1);
  let extentCode = $state(""); // text whose size sets the scale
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

  /**
   * Command (renders into the pane, updates `shown`, calls onsettle). Animates from `shown` to `target`.
   * A newer call interrupts an older one: the older typing snaps to its end first, so nothing restarts from stale text.
   * Typing is driven by elapsed time (frames are skipped when the page is slow) and never takes longer than maxTypeMs.
   */
  function transition(target) {
    const gen = ++generation;
    if (pendingTarget !== null) {
      shown = keyed(pendingTarget);
      renderer.replace(decorate(shown));
      onsettle(pendingTarget);
      pendingTarget = null;
    }
    const next = keyed(target);
    if (!renderer || target === shown.code) {
      renderer?.replace(decorate(next));
      shown = next;
      extentCode = target;
      onsettle(target);
      return;
    }
    renderer.options.globalScale = scale;
    if (mode !== "type") {
      const { to } = syncTokenKeys(shown, next);
      shown = to;
      extentCode = target;
      onsettle(target);
      renderer.render(decorate(to));
      return;
    }
    const frames = typingFrames(shown.code, target);
    const area = (text) => textExtent(text, TAB_SIZE).cols * textExtent(text, TAB_SIZE).lines;
    extentCode = area(shown.code) > area(target) ? shown.code : target;
    const totalMs = Math.min(maxTypeMs, (frames.length * 1000) / typeCharsPerSecond);
    const start = performance.now();
    pendingTarget = target;
    let lastIndex = -1;
    const step = (now) => {
      if (gen !== generation) return;
      const index = Math.min(frames.length - 1, Math.floor(((now - start) / totalMs) * frames.length));
      if (index < frames.length - 1) {
        if (index !== lastIndex && index >= 0) renderer.replace(decorate(keyed(frames[index].text), frames[index].caret));
        lastIndex = index;
        requestAnimationFrame(step);
        return;
      }
      pendingTarget = null;
      shown = next;
      renderer.replace(decorate(next));
      extentCode = target;
      onsettle(target);
    };
    requestAnimationFrame(step);
  }

  onMount(() => {
    let alive = true;
    getHighlighter().then((h) => {
      if (!alive) return;
      highlighter = h;
      measureCell();
      renderer = new MagicMoveRenderer(preEl, { duration: durationMs, animateContainer: true, containerStyle: false, stagger: 0 });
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
    scale = fitScale(textExtent(extentCode || " ", TAB_SIZE), cell, { w: paneW, h: paneH }, fill, maxScale);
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
  <div class="stage" class:dim style:transform={`translate(-50%, -50%) scale(${scale})`}>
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
    left: 50%;
    top: 50%;
    transform-origin: center;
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
