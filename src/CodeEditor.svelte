<!--
  CodeEditor: a CodeMirror editor colored exactly like the slides (same highlighter), at the slides' size and padding.
  Editing as in an editor: undo/redo, Cmd+[ and Cmd+] indent and outdent, Alt+Up/Down move lines, Cmd+F find.
  Multiple cursors: Cmd+click adds one, Cmd+Alt+Up/Down adds one above/below, Alt+drag selects a column,
  Cmd+D adds the next match, Cmd+Shift+L every match. Tab types a real tab (dtab needs them); with a selection it indents.
  Tab and space glyphs show or hide separately, with the same glyphs and colors as the slides. highlight false: plain text.
-->
<script>
  import { onMount } from "svelte";
  import { EditorState, Compartment } from "@codemirror/state";
  import { EditorView, keymap, drawSelection, highlightWhitespace, rectangularSelection, crosshairCursor } from "@codemirror/view";
  import { history, historyKeymap, defaultKeymap, insertTab, indentLess } from "@codemirror/commands";
  import { search, searchKeymap, highlightSelectionMatches } from "@codemirror/search";
  import { indentUnit } from "@codemirror/language";
  import { getHighlighter } from "./textanim/highlighter.js";
  import { COLORS } from "./textanim/theme.js";
  import { dtabHighlight } from "./editor/dtabHighlight.js";

  let { value = $bindable(""), showTabs = true, showSpaces = false, highlight = true, zoom = 1 } = $props(); // zoom: as on the slides

  const TAB_SIZE = 4;
  const THEME = EditorView.theme(
    {
      "&": { height: "100%", background: "transparent", color: "var(--fg)" },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "var(--code-line-height)" },
      ".cm-content": { padding: "var(--code-pad-top) var(--space-l) var(--space-l) var(--code-pad-left)", caretColor: "var(--caret-color)" },
      ".cm-line": { padding: "0" }, // text starts exactly where the slides start it
      ".cm-cursor": { borderLeftColor: "var(--caret-color)" },
      "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { background: "var(--selection-bg)" },
      ".cm-selectionMatch": { background: "var(--selection-bg)" },
      ".cm-panels": { background: "var(--bg)", color: "var(--fg)", fontSize: "var(--small-font-size)" },
    },
    { dark: true },
  );
  const TAB_KEYS = [
    { key: "Tab", run: insertTab }, // a tab character at the caret; with a selection, indent the lines
    { key: "Shift-Tab", run: indentLess },
  ];

  let host;
  let view;
  let highlighter;
  const colors = new Compartment(); // syntax colors, swapped out when highlighting is off
  const colorsFor = (on) => (on ? dtabHighlight(highlighter) : []);

  onMount(() => {
    let alive = true;
    getHighlighter().then((loaded) => {
      if (!alive) return;
      highlighter = loaded;
      view = new EditorView({
        parent: host,
        state: EditorState.create({
          doc: value,
          extensions: [
            history(),
            drawSelection(),
            rectangularSelection(), // Alt+drag: a cursor on every line of a column
            crosshairCursor(), // the pointer shows when Alt is down
            highlightWhitespace(),
            search({ top: true }),
            highlightSelectionMatches(),
            EditorState.allowMultipleSelections.of(true),
            EditorState.tabSize.of(TAB_SIZE),
            indentUnit.of("\t"), // indenting adds tabs: dtab's structure
            keymap.of([...TAB_KEYS, ...defaultKeymap, ...historyKeymap, ...searchKeymap]),
            colors.of(colorsFor(highlight)),
            THEME,
            EditorView.updateListener.of((update) => {
              if (update.docChanged) value = update.state.doc.toString();
            }),
          ],
        }),
      });
      view.focus();
    });
    return () => {
      alive = false;
      view?.destroy();
    };
  });

  $effect(() => {
    const on = highlight;
    view?.dispatch({ effects: colors.reconfigure(colorsFor(on)) });
  });

  // A value set from outside (not typed here) replaces the text.
  $effect(() => {
    const text = value;
    if (view && text !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
  });
</script>

<div
  class="editor"
  bind:this={host}
  style:--zoom={zoom}
  style:--ws-tab-color={showTabs ? COLORS.tabGlyphShown : "transparent"}
  style:--ws-space-color={showSpaces ? COLORS.spaceGlyphShown : "transparent"}
></div>

<style>
  .editor {
    position: absolute;
    inset: 0;
    font-size: calc(var(--code-font-size) * var(--zoom));
  }
  .editor :global(.cm-editor .cm-highlightTab),
  .editor :global(.cm-editor .cm-highlightSpace) {
    position: relative;
    background-image: none;
  }
  .editor :global(.cm-editor .cm-highlightTab)::before,
  .editor :global(.cm-editor .cm-highlightSpace)::before {
    position: absolute;
    left: 0;
  }
  .editor :global(.cm-editor .cm-highlightTab)::before {
    content: "→";
    color: var(--ws-tab-color);
  }
  .editor :global(.cm-editor .cm-highlightSpace)::before {
    content: "·";
    color: var(--ws-space-color);
  }
</style>
