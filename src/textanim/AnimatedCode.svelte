<!--
  AnimatedCode: a code pane that animates from its previous text to its new text, like an editor.
  The text is anchored at the top left and drawn at an authored zoom, so it never wanders while it changes.
  A zoom change never happens during an edit: zooming out comes before it, zooming in after it.
  When the text is taller than the pane, it scrolls to keep the changed line in view, and the wheel scrolls it.
  scrollTo (a 0-based line) pins that line at the top instead; changing it glides there.

  mode "edit":   editSteps, one line per step, top to bottom. New and rewritten lines are typed with a caret;
                 a deleted line glides away (shiki-magic-move token morph), and so do lines that only reindent.
  mode "type":   the same steps, deletions backspaced too.
  mode "restructure": edit in the order that keeps the meaning: editSteps (deletions first or last) or its mirror,
                 whichever leaves the fewest in-between texts meaning something else (needs the `meaning` prop).
  mode "retype": typewriter-erase back to the start both texts share (often nothing), then type the rest
                 (for unrelated texts: cube1 then cube1 with more lines keeps cube1).
  mode "move":   one morph of the whole text (when the point is that the same tokens rearrange).
  mode "snap":   no animation (jumps from the slide overview).
  cursor:        a big deletion is drag-selected, then deleted at once; a block of lines commented or
                 uncommented together is selected, then toggled at once (as an editor does).
  onsettle(text) fires whenever an intermediate or final text is in place, so other panes can follow step by step.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { MagicMoveRenderer } from "shiki-magic-move/renderer";
  import { toKeyedTokens, syncTokenKeys } from "shiki-magic-move/core";
  import "shiki-magic-move/dist/style.css";
  import { getHighlighter, dtabTokens } from "./highlighter.js";
  import { THEME, COLORS } from "./theme.js";
  import { markWhitespace, insertCaret, recolorJsonContainerKeys, markSelection, exactOffsets } from "./tokens.js";
  import { typingFrames, editHunk, alignToLines, blockComment, lineSpan, mergeDeletions } from "./typing.js";
  import { editSteps, mirroredSteps, brokenSteps, effectiveMode, onlyMoves } from "./steps.js";
  import { firstChangedLine, followScroll, clampScroll } from "./fit.js";

  let {
    code = "",
    lang = "dtab",
    mode = "edit",
    cursor = false,
    zoom = 1.6,
    showTabs = false,
    showSpaces = false,
    plain = false, // no syntax colors: every token in the text color
    durationMs = 500,
    typeCharsPerSecond = 40,
    maxTypeMs = 2500,
    maxEraseMs = 700,
    stepIntervalMs = 420,
    maxSequenceMs = 2600,
    dim = false,
    onsettle = () => {},
    meaning = null, // text -> canonical meaning (null for an error); lets restructure keep the meaning
    scrollTo = null, // line pinned at the top; null follows the edit
  } = $props();

  const TAB_SIZE = 4;
  const TAB_GLYPH = "→";
  const SPACE_GLYPH = "·";
  const PAD_LEFT_PX = 56; // same as --code-pad-left in styles.css (the playground editor uses it)
  const PAD_TOP_PX = 64; // clear of the pane label; same as --code-pad-top in styles.css
  const PAD_BOTTOM_PX = 40;
  const DELAY_MOVE = 0.45; // moves start once leaving tokens have mostly faded (fraction of duration)
  const DELAY_ENTER = 0.8; // new tokens fade in after the moves have landed
  const BIG_DELETE_CHARS = 12; // deleting more than this (or any newline) is a selection, not backspacing
  const DRAG_MS_PER_CHAR = 10; // a selection drag sweeps this fast, within the bounds below
  const DRAG_MIN_MS = 180;
  const DRAG_MAX_MS = 480;
  const SELECT_HOLD_MS = 200; // the selection stays this long before the edit lands
  const SELECTED_STYLE = { background: "var(--selection-bg)" };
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
    const result = lang === "dtab" ? dtabTokens(highlighter, text) : highlighter.codeToTokens(text, { lang, theme: THEME.name });
    const info = toKeyedTokens(text, result.tokens, lang);
    return { ...info, tokens: exactOffsets(info.tokens), bg: "transparent", fg: result.fg };
  }

  /** Pure function. Display tokens: JSON key recoloring, optional caret, whitespace marking. */
  function decorate(info, caret, selection) {
    let tokens = info.tokens;
    if (lang === "json") tokens = recolorJsonContainerKeys(tokens, COLORS.keyLeaf, COLORS.keyObject);
    if (plain) tokens = tokens.map((token) => ({ ...token, color: COLORS.fg }));
    if (caret !== undefined) tokens = insertCaret(tokens, caret);
    if (selection) tokens = markSelection(tokens, selection[0], selection[1], SELECTED_STYLE);
    return { ...info, tokens: markWhitespace(tokens, TAB_SIZE, TAB_GLYPH, SPACE_GLYPH).map(classToStyle) };
  }

  /**
   * Pure function. Whitespace tokens get their color as an inline CSS variable instead of a class:
   * magic move sets `el.className` after starting a move, which drops its move class, so classed tokens jump.
   */
  function classToStyle(token) {
    if (token.htmlClass !== "ws-tab" && token.htmlClass !== "ws-space") return token;
    const { htmlClass, ...rest } = token;
    return { ...rest, htmlStyle: { ...token.htmlStyle, color: `var(--${htmlClass}-color)` } };
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const WHEEL_SETTLE_MS = 150; // scroll follows the wheel directly; the eased transform returns after this pause
  let wheeling = $state(false);
  let wheelTimer;

  /** Command (sets scroll). Scrolls the text by the wheel, within the content. */
  function onwheel(event) {
    const visible = paneH - PAD_TOP_PX - PAD_BOTTOM_PX;
    const next = clampScroll(scroll + event.deltaY, shown.code.split("\n").length, cellLineH * appliedZoom, visible);
    if (next === scroll) return;
    event.preventDefault();
    scroll = next;
    wheeling = true;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => (wheeling = false), WHEEL_SETTLE_MS);
  }

  /** Command (sets scroll). Scrolls to the pinned line (scrollTo), else so the first line that differs between `from` and `to` is visible. */
  function follow(from, to, z) {
    const visible = paneH - PAD_TOP_PX - PAD_BOTTOM_PX;
    const lines = to.split("\n").length, lineH = cellLineH * z;
    scroll = scrollTo === null ? followScroll(firstChangedLine(from, to), lines, lineH, visible) : clampScroll(scrollTo * lineH, lines, lineH, visible);
  }

  /** Command (renders; updates `shown` unless a caret or selection is drawn). Shows `text` at once. */
  function show(text, caret, selection) {
    const next = keyed(text);
    renderer.replace(decorate(next, caret, selection));
    if (caret === undefined && !selection) shown = next;
  }

  /**
   * Command (renders frames). Drags a selection over `text` from `start` to `end` with the caret on its moving
   * edge, then holds it. Resolves false if interrupted.
   */
  function dragSelect(text, start, end, gen) {
    const ms = Math.min(DRAG_MAX_MS, Math.max(DRAG_MIN_MS, (end - start) * DRAG_MS_PER_CHAR));
    const begin = performance.now();
    return new Promise((resolve) => {
      const step = (now) => {
        if (gen !== generation) return resolve(false);
        const t = Math.min(1, (now - begin) / ms);
        const edge = start + Math.round((end - start) * t);
        show(text, edge, [start, edge]);
        if (t < 1) return requestAnimationFrame(step);
        wait(SELECT_HOLD_MS).then(() => resolve(gen === generation));
      };
      requestAnimationFrame(step);
    });
  }

  const isBigDelete = (removed) => removed.includes("\n") || removed.length > BIG_DELETE_CHARS;

  /** Command (renders, updates `shown`). With the cursor on, selects a big deleted span of the step to `text` and deletes it at once. Resolves false if interrupted. */
  async function selectAndDelete(text, gen) {
    const { start, removed } = alignToLines(shown.code, editHunk(shown.code, text));
    if (!cursor || !isBigDelete(removed)) return true;
    if (!(await dragSelect(shown.code, start, start + removed.length, gen))) return false;
    show(shown.code.slice(0, start) + shown.code.slice(start + removed.length));
    return true;
  }

  /** Command (renders, updates `shown`). Selects lines first..last, toggles their comments at once, holds, deselects. */
  async function toggleBlock(target, { first, last }, gen) {
    const [start, end] = lineSpan(shown.code, first, last);
    if (!(await dragSelect(shown.code, start, end, gen))) return false;
    show(target, undefined, lineSpan(target, first, last));
    await wait(SELECT_HOLD_MS);
    if (gen !== generation) return false;
    show(target);
    return true;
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

  /**
   * Pure function (`meaning` is pure). The line-by-line plan: editSteps, or for restructure whichever of
   * editSteps, editSteps with deletions last, and the mirror keeps the meaning in the most in-between texts
   * (ties keep the earlier plan).
   */
  function planSteps(from, to, how) {
    const forward = editSteps(from, to, true);
    if (how !== "restructure" || !meaning) return forward;
    const plans = [forward, editSteps(from, to, true, true), mirroredSteps(from, to)];
    const broken = plans.map((steps) => brokenSteps(steps, from, to, meaning));
    return plans[broken.indexOf(Math.min(...broken))];
  }

  /**
   * Pure function. True when typing the one differing span takes fewer keystrokes than editing line by line.
   * Ties go line by line: it opens new lines before filling them, so nothing below gets pushed sideways.
   * So does a span that types a newline in front of text on its line (that text would ride along).
   */
  function directIsShorter(from, to) {
    const { start, added } = editHunk(from, to);
    const restOfLine = to.slice(start + added.length).split("\n")[0];
    if (added.includes("\n") && restOfLine !== "") return false;
    const steps = planSteps(from, to, mode);
    const lineByLine = steps.reduce((n, text, i) => n + typingFrames(i ? steps[i - 1] : from, text).length, 0);
    return typingFrames(from, to).length < lineByLine;
  }

  /** Command (renders typing frames). Types from `shown` to `text` within `ms`. Resolves false if interrupted. */
  async function typeTo(text, ms, gen) {
    const before = typingFrames(shown.code, text).length;
    if (!(await selectAndDelete(text, gen))) return false;
    const frames = typingFrames(shown.code, text);
    ms *= frames.length / Math.max(1, before); // a selected deletion takes its own time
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
        const kept = target.slice(0, editHunk(shown.code, target).start); // a person keeps what already matches
        const eraseMs = Math.min(maxEraseMs, (shown.code.length - kept.length) * (500 / typeCharsPerSecond));
        if (!(await typeTo(kept, eraseMs, gen))) return;
        onsettle(target); // panes that follow (the JSON) write their new text while this one types
        if (!(await typeTo(target, Math.min(maxTypeMs, target.length * (1000 / typeCharsPerSecond)), gen))) return;
        onsettle(target);
      } else if (cursor && blockComment(shown.code, target)) {
        if (!(await toggleBlock(target, blockComment(shown.code, target), gen))) return;
        onsettle(target);
      } else if (directIsShorter(shown.code, target)) {
        // One small span differs (e.g. a single newline backspaced): type it as one edit, like a person.
        const chars = typingFrames(shown.code, target).length;
        if (!(await typeTo(target, Math.min(maxTypeMs, chars * (1000 / typeCharsPerSecond)), gen))) return;
        onsettle(target);
      } else {
        const planned = planSteps(shown.code, target, how);
        const steps = cursor ? mergeDeletions(shown.code, planned) : planned;
        const before = (i) => (i ? steps[i - 1] : shown.code);
        // New and rewritten lines are typed, as a person would. In edit mode a deleted line is selected and glides away.
        // Code that only moves (a run of reindents) glides in either mode, over a full transition.
        const moves = steps.map((text, i) => onlyMoves(before(i), text));
        // Opening an empty line pushes the text below down: it glides there (a morph), then the line is typed.
        const opens = steps.map((text, i) => {
          const { removed, added } = editHunk(before(i), text);
          return !removed && /^\n+$/.test(added);
        });
        const typed = steps.map((text, i) => !moves[i] && !opens[i] && (how === "type" || lineCount(text) >= lineCount(before(i))));
        const stepMs = Math.min(stepIntervalMs, maxSequenceMs / steps.length);
        const typedChars = steps.reduce((n, text, i) => n + (typed[i] ? typingFrames(before(i), text).length : 0), 0);
        const msPerChar = Math.min(1000 / typeCharsPerSecond, maxTypeMs / Math.max(1, typedChars));
        // Restructuring promises the same meaning: an in-between text that means something else is not passed on.
        const start = shown.code;
        const settles = steps.map((text) => how !== "restructure" || !meaning || !brokenSteps([text], start, target, meaning));
        for (const [i, text] of steps.entries()) {
          if (typed[i]) {
            if (!(await typeTo(text, typingFrames(shown.code, text).length * msPerChar, gen))) return;
          } else {
            if (lineCount(text) < lineCount(shown.code) && !(await selectAndDelete(text, gen))) return;
            morph(text, moves[i] ? durationMs : stepMs * STEP_MORPH_SHARE);
            await wait(moves[i] ? durationMs : stepMs);
          }
          if (gen !== generation) return;
          if (settles[i]) onsettle(text);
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
      follow(code, code, zoom);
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

  // Highlighting switched on or off: redraw the text as it is (a transition in progress picks it up by itself).
  $effect(() => {
    void plain;
    untrack(() => highlighter && !busy && show(shown.code));
  });

  // A new pinned line with the same text glides there (a transition in progress lands on it by itself).
  $effect(() => {
    void scrollTo;
    untrack(() => highlighter && !busy && follow(shown.code, shown.code, appliedZoom));
  });
</script>

<div
  class="pane"
  bind:clientHeight={paneH}
  {onwheel}
  data-busy={busy}
  style:--ws-tab-color={showTabs ? COLORS.tabGlyphShown : "transparent"}
  style:--ws-space-color={showSpaces ? COLORS.spaceGlyphShown : "transparent"}
  style:--anim-ms={durationMs + "ms"}
  style:--leave-share={DELAY_MOVE}
  style:--enter-share={1 - DELAY_ENTER + 0.3}
>
  <div class="stage" class:dim class:wheeling style:transform={`translate(${PAD_LEFT_PX}px, ${PAD_TOP_PX - scroll}px) scale(${appliedZoom})`}>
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
  .stage.wheeling {
    transition: opacity var(--anim-ms) ease;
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
