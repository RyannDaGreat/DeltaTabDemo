<!--
  CodeEditor: a textarea laid exactly over Shiki-highlighted text, so typing looks like the slides.
  Tab inserts a tab character (dtab needs real tabs). Whitespace glyphs use the same marking as the slides.
-->
<script>
  import { onMount } from "svelte";
  import { getHighlighter } from "./textanim/highlighter.js";
  import { THEME, COLORS } from "./textanim/theme.js";
  import { markWhitespace } from "./textanim/tokens.js";
  import { toKeyedTokens } from "shiki-magic-move/core";

  let { value = $bindable(""), showTabs = true, showSpaces = false, zoom = 1 } = $props(); // zoom: as on the slides

  const TAB_SIZE = 4;
  let highlighter = $state(null);
  let textarea;
  let pre;

  onMount(() => {
    getHighlighter().then((h) => (highlighter = h));
  });

  const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  let html = $derived.by(() => {
    if (!highlighter) return escape(value);
    const { tokens } = highlighter.codeToTokens(value, { lang: "dtab", theme: THEME.name });
    const marked = markWhitespace(toKeyedTokens(value, tokens).tokens, TAB_SIZE, "→", "·");
    return marked
      .map((t) => {
        if (t.content === "\n") return "\n";
        const cls = t.htmlClass ? ` class="${t.htmlClass}"` : "";
        const style = t.color ? ` style="color:${t.color}"` : "";
        return `<span${cls}${style}>${escape(t.content)}</span>`;
      })
      .join("") + "\n";
  });

  function onkeydown(event) {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const { selectionStart: a, selectionEnd: b } = textarea;
    value = value.slice(0, a) + "\t" + value.slice(b);
    requestAnimationFrame(() => textarea.setSelectionRange(a + 1, a + 1));
  }

  const syncScroll = () => {
    pre.scrollTop = textarea.scrollTop;
    pre.scrollLeft = textarea.scrollLeft;
  };
</script>

<div
  class="editor"
  style:--zoom={zoom}
  style:--ws-tab-color={showTabs ? COLORS.tabGlyphShown : "transparent"}
  style:--ws-space-color={showSpaces ? COLORS.spaceGlyphShown : "transparent"}
>
  <pre bind:this={pre} aria-hidden="true">{@html html}</pre>
  <textarea bind:this={textarea} bind:value {onkeydown} onscroll={syncScroll} spellcheck="false" autocomplete="off"></textarea>
</div>

<style>
  .editor {
    position: absolute;
    inset: 0;
  }
  pre,
  textarea {
    position: absolute;
    inset: 0;
    margin: 0;
    padding: var(--code-pad-top) var(--space-l) var(--space-l) var(--code-pad-left);
    border: 0;
    overflow: auto;
    white-space: pre;
    font-family: var(--font-mono);
    font-size: calc(var(--code-font-size) * var(--zoom));
    line-height: var(--code-line-height);
    tab-size: 4;
    background: transparent;
  }
  pre {
    color: var(--fg);
    pointer-events: none;
  }
  textarea {
    color: transparent;
    caret-color: var(--caret-color);
    resize: none;
    outline: none;
  }
  textarea::selection {
    background: rgba(240, 197, 96, 0.25);
  }
  pre :global(.ws-tab) {
    color: var(--ws-tab-color) !important;
  }
  pre :global(.ws-space) {
    color: var(--ws-space-color) !important;
  }
</style>
