<!--
  ViewControls: the top bar's view controls, shared by the slides and the playground: show cube, show spaces,
  show tabs, syntax highlighting, the right pane's language, and the GitHub link, in a HoverBar.
  `before` puts extra buttons in front (the slides' previous / next). `follow` (the slides' own language) adds an
  "as slides" choice to the language menu; picking it (lang "") follows the slides again.
-->
<script>
  import GithubLink from "./GithubLink.svelte";
  import HoverBar from "./HoverBar.svelte";
  import { PREVIEW_LANGS, LANG_NAMES } from "./preview.js";

  let { cube, spaces, tabs, highlight, lang, follow = null, oncube, onspaces, ontabs, onhighlight, onlang, before } = $props();
  const TOGGLES = [
    ["show cube", () => cube, (v) => oncube(v)],
    ["show spaces", () => spaces, (v) => onspaces(v)],
    ["show tabs", () => tabs, (v) => ontabs(v)],
    ["highlighting", () => highlight, (v) => onhighlight(v)],
  ];
</script>

<HoverBar>
  {@render before?.()}
  {#each TOGGLES as [label, get, set]}
    <label><input type="checkbox" checked={get()} onchange={(event) => set(event.currentTarget.checked)} /> {label}</label>
  {/each}
  <select title="Language of the right pane" value={lang} onchange={(event) => onlang(event.currentTarget.value)}>
    {#if follow}<option value="">as slides ({LANG_NAMES[follow]})</option>{/if}
    {#each PREVIEW_LANGS as option}<option value={option}>{LANG_NAMES[option]}</option>{/each}
  </select>
  <GithubLink />
</HoverBar>

<style>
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
