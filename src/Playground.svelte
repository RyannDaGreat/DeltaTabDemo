<!--
  Playground: the slides' layout (Panels), with an editor in the dtab pane. JSON and scene update live. Text persists in localStorage.
-->
<script>
  import { parseResult } from "./parse.js";
  import CodeEditor from "./CodeEditor.svelte";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Panels from "./Panels.svelte";
  import GithubLink from "./GithubLink.svelte";

  let { initial = "", onback } = $props();

  const STORAGE_KEY = "dtab-playground";
  const TRANSITION_MS = 500;
  const DTAB_ZOOM = 1.5; // same sizes as the scene slides ("Try it")
  const JSON_ZOOM = 1.3;
  const TYPING_SETTLE_MS = 250; // wait this long after the last keystroke before animating the JSON

  let text = $state(initial || localStorage.getItem(STORAGE_KEY) || "cube\tcolor tomato\n");
  let settledText = $state(text);
  let result = $derived(parseResult(settledText));
  let lastGood = $state(parseResult(""));
  let showSpaces = $state(true);
  let splitL = $state([0.5]);
  let splitS = $state([0.5]);

  $effect(() => {
    localStorage.setItem(STORAGE_KEY, text);
    const current = text;
    const timer = setTimeout(() => (settledText = current), TYPING_SETTLE_MS);
    return () => clearTimeout(timer);
  });
  $effect(() => {
    if (!result.error) lastGood = result;
  });

  function onkeydown(event) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    onback();
  }
</script>

<svelte:window {onkeydown} />

<div class="play">
  <header>
    <button onclick={onback}>← slides</button>
    <h1>Playground</h1>
    <span class="right">
      <label><input type="checkbox" bind:checked={showSpaces} /> show spaces</label>
      <GithubLink />
    </span>
  </header>
  <main>
    <Panels bind:split={splitL} bind:lsplit={splitS} data={lastGood.data} error={result.error} durationMs={TRANSITION_MS}>
      {#snippet dtab()}
        <CodeEditor bind:value={text} {showSpaces} zoom={DTAB_ZOOM} />
      {/snippet}
      {#snippet json()}
        <AnimatedCode code={lastGood.json} lang="json" mode="move" zoom={JSON_ZOOM} durationMs={TRANSITION_MS} dim={!!result.error} />
      {/snippet}
    </Panels>
  </main>
</div>

<style>
  .play {
    display: grid;
    grid-template-rows: var(--title-height) 1fr;
    height: 100%;
  }
  header {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    padding: 0 var(--space-m);
    border-bottom: 1px solid var(--hairline);
  }
  h1 {
    margin: 0;
    font-size: var(--title-font-size);
    font-weight: 400;
  }
  button,
  label {
    justify-self: start;
    color: var(--muted);
    background: none;
    border: 0;
    font: inherit;
    font-size: var(--small-font-size);
    cursor: pointer;
  }
  .right {
    display: flex;
    align-items: center;
    gap: var(--space-m);
    justify-self: end;
  }
  button:hover,
  label:hover {
    color: var(--fg);
  }
  main {
    position: relative;
    min-height: 0;
  }
</style>
