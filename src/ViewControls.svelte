<!--
  ViewControls: the top bar's view controls, shared by the slides and the playground: show cube, show spaces,
  show tabs, syntax highlighting, the right pane's language, and the GitHub link, in a HoverBar.
  One "show" word heads the checkboxes, so the bar stays narrow. `follow` (the slides' own language) adds an
  "as slides" choice to the language menu; picking it (lang "") follows the slides again.
-->
<script>
  import GithubLink from "./GithubLink.svelte";
  import HoverBar from "./HoverBar.svelte";
  import { PREVIEW_LANGS, LANG_NAMES } from "./preview.js";

  let { cube, spaces, tabs, highlight, lang, follow = null, oncube, onspaces, ontabs, onhighlight, onlang } = $props();
  const TOGGLES = [
    ["cube", () => cube, (v) => oncube(v)],
    ["spaces", () => spaces, (v) => onspaces(v)],
    ["tabs", () => tabs, (v) => ontabs(v)],
    ["colors", () => highlight, (v) => onhighlight(v)], // syntax highlighting
  ];
</script>

<HoverBar>
  <span class="show">show</span>
  {#each TOGGLES as [label, get, set]}
    <label><input type="checkbox" checked={get()} onchange={(event) => set(event.currentTarget.checked)} /> {label}</label>
  {/each}
  <select title="Language of the right pane" value={lang} onchange={(event) => {
      event.currentTarget.blur(); // the arrows go back to the slides
      onlang(event.currentTarget.value);
    }}
  >
    {#if follow}<option value="">as slides ({LANG_NAMES[follow]})</option>{/if}
    {#each PREVIEW_LANGS as option}<option value={option}>{LANG_NAMES[option]}</option>{/each}
  </select>
  <GithubLink />
</HoverBar>

<style>
  .show {
    color: var(--faint);
    font-size: var(--small-font-size);
  }
  select {
    padding: 0 var(--space-xs);
    color: var(--muted);
    background: var(--bg);
    border: 1px solid var(--hairline);
    border-radius: var(--check-radius);
    font: inherit;
    font-size: var(--small-font-size);
    cursor: pointer;
  }
  select:hover {
    color: var(--fg);
  }
</style>
