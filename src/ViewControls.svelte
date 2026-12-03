<!--
  ViewControls: the top bar's view toggles, shared by the slides and the playground: show cube, show spaces,
  show tabs, and the GitHub link, in a HoverBar. `before` puts extra buttons in front (the slides' previous / next).
-->
<script>
  import GithubLink from "./GithubLink.svelte";
  import HoverBar from "./HoverBar.svelte";

  let { cube, spaces, tabs, oncube, onspaces, ontabs, before } = $props();
  const TOGGLES = [
    ["show cube", () => cube, (v) => oncube(v)],
    ["show spaces", () => spaces, (v) => onspaces(v)],
    ["show tabs", () => tabs, (v) => ontabs(v)],
  ];
</script>

<HoverBar>
  {@render before?.()}
  {#each TOGGLES as [label, get, set]}
    <label><input type="checkbox" checked={get()} onchange={(event) => set(event.currentTarget.checked)} /> {label}</label>
  {/each}
  <GithubLink />
</HoverBar>
