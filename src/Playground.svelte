<!--
  Playground: type dtab on the left, see JSON and the 3D scene update live. Text persists in localStorage.
-->
<script>
  import { fade } from "svelte/transition";
  import { parseResult } from "./parse.js";
  import CodeEditor from "./CodeEditor.svelte";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Scene from "./scene/Scene.svelte";
  import SplitPane from "./lib/SplitPane.svelte";

  let { initial = "", onback } = $props();

  const STORAGE_KEY = "dtab-playground";
  const TRANSITION_MS = 500;
  const TYPING_SETTLE_MS = 250; // wait this long after the last keystroke before animating the JSON

  let text = $state(initial || localStorage.getItem(STORAGE_KEY) || "cube\tcolor tomato\n");
  let settledText = $state(text);
  let result = $derived(parseResult(settledText));
  let lastGood = $state(parseResult(""));
  let showSpaces = $state(false);
  let splitL = $state([0.5]);
  let splitR = $state([0.45]);

  $effect(() => {
    localStorage.setItem(STORAGE_KEY, text);
    const current = text;
    const timer = setTimeout(() => (settledText = current), TYPING_SETTLE_MS);
    return () => clearTimeout(timer);
  });
  $effect(() => {
    if (!result.error) lastGood = result;
  });
</script>

<div class="play">
  <header>
    <button onclick={onback}>← slides</button>
    <h1>Playground</h1>
    <label><input type="checkbox" bind:checked={showSpaces} /> show spaces</label>
  </header>
  <main>
    <SplitPane orientation="horizontal" bind:splits={splitL}>
      {#snippet children(i)}
        {#if i === 0}
          <span class="label">dtab</span>
          <CodeEditor bind:value={text} {showSpaces} />
        {:else}
          <SplitPane orientation="vertical" bind:splits={splitR}>
            {#snippet children(j)}
              {#if j === 0}
                <span class="label">JSON</span>
                <AnimatedCode code={lastGood.json} lang="json" mode="move" zoom={1} durationMs={TRANSITION_MS} dim={!!result.error} />
                {#if result.error}<div class="error" transition:fade={{ duration: TRANSITION_MS / 2 }}>{result.error}</div>{/if}
              {:else}
                <div class="scene-pane"><Scene data={lastGood.data} durationMs={TRANSITION_MS} /></div>
              {/if}
            {/snippet}
          </SplitPane>
        {/if}
      {/snippet}
    </SplitPane>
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
  label {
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
  .label {
    position: absolute;
    top: var(--space-m);
    left: var(--space-m);
    z-index: 2;
    color: var(--faint);
    font-size: var(--label-font-size);
    letter-spacing: var(--label-tracking);
    text-transform: uppercase;
  }
  .error {
    position: absolute;
    left: 50%;
    bottom: var(--space-l);
    transform: translateX(-50%);
    z-index: 3;
    max-width: 90%;
    padding: var(--space-s) var(--space-m);
    color: var(--error);
    border-left: 2px solid var(--error);
    background: var(--bg-raised);
    font-family: var(--font-mono);
    font-size: var(--error-font-size);
  }
  .scene-pane {
    position: absolute;
    inset: 0;
    border-top: 1px solid var(--hairline);
  }
</style>
