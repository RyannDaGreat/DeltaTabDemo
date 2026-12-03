<!--
  ViewControls: the top bar's view toggles, shared by the slides and the playground: show cube, show spaces,
  show tabs, and the GitHub link. Hidden until the mouse is over the top bar (the <header> it sits in).
  `before` puts extra buttons in front (the slides' previous / next).
  Mousedown is cancelled so the controls never take focus: Space and the arrows keep driving the slides, and the
  playground editor keeps its caret.
-->
<script>
  import GithubLink from "./GithubLink.svelte";

  let { cube, spaces, tabs, oncube, onspaces, ontabs, before } = $props();
  const TOGGLES = [
    ["show cube", () => cube, (v) => oncube(v)],
    ["show spaces", () => spaces, (v) => onspaces(v)],
    ["show tabs", () => tabs, (v) => ontabs(v)],
  ];
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bar" onmousedown={(event) => event.preventDefault()}>
  {@render before?.()}
  {#each TOGGLES as [label, get, set]}
    <label><input type="checkbox" checked={get()} onchange={(event) => set(event.currentTarget.checked)} /> {label}</label>
  {/each}
  <GithubLink />
</div>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-m);
    opacity: 0;
    transition: opacity var(--overview-ms) var(--overview-ease);
  }
  :global(header:hover) .bar {
    opacity: 1;
  }
  .bar :global(button) {
    display: grid;
    padding: 0;
    color: var(--faint);
    background: none;
    border: 0;
    font-size: var(--icon-size);
    cursor: pointer;
  }
  label {
    color: var(--muted);
    font-size: var(--small-font-size);
    cursor: pointer;
  }
  .bar :global(button:hover),
  label:hover {
    color: var(--fg);
  }
</style>
