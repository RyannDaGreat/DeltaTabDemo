<!--
  Playground: the slides' layout (Panels), with an editor in the dtab pane. JSON and scene update live. Text persists in localStorage.
  onchange(text) reports every edit (App writes it into the slide being edited, if any).
-->
<script>
  import { parseResult } from "./parse.js";
  import CodeEditor from "./CodeEditor.svelte";
  import AnimatedCode from "./textanim/AnimatedCode.svelte";
  import Panels from "./Panels.svelte";
  import ViewControls from "./ViewControls.svelte";
  import { tween } from "./tween.js";
  import HoverBar from "./HoverBar.svelte";
  import { previewText } from "./preview.js";
  import { untrack } from "svelte";

  const SCENE_SPLIT = 0.5; // scene boundary when the scene is shown and no slide gave one
  const SCENE_HIDDEN = 1; // lsplit that hides the scene (as in the deck)
  let { initial = "", initialLsplit = SCENE_SPLIT, title = "Playground", onchange, onback, fileControls } = $props();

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
  let showTabs = $state(true);
  let showHighlight = $state(true);
  let previewLang = $state("json"); // the right pane's language (top bar menu)
  let previewCode = $derived(previewText(previewLang, lastGood.text, lastGood.data, 0));
  let splitL = $state([0.5]);
  let splitS = $state([initialLsplit]);
  let showScene = $state(initialLsplit < SCENE_HIDDEN);
  let sceneSplit = initialLsplit < SCENE_HIDDEN ? initialLsplit : SCENE_SPLIT; // where the boundary returns to

  /** Command (sets showScene, tweens splitS). Shows or hides the scene pane, keeping the last boundary to come back to. */
  function toggleScene(show) {
    showScene = show;
    if (!showScene) sceneSplit = splitS[0];
    tween(splitS[0], showScene ? sceneSplit : SCENE_HIDDEN, TRANSITION_MS, (v) => (splitS = [v]));
  }

  $effect(() => {
    localStorage.setItem(STORAGE_KEY, text);
    const current = text;
    untrack(() => onchange?.(current));
    const timer = setTimeout(() => (settledText = current), TYPING_SETTLE_MS);
    return () => clearTimeout(timer);
  });
  $effect(() => {
    if (!result.error) lastGood = result;
  });

  function onkeydown(event) {
    if (event.key !== "Escape" || event.defaultPrevented) return; // the editor used it (closing find)
    event.preventDefault();
    onback();
  }
</script>

<svelte:window {onkeydown} />

<div class="play">
  <header>
    <span class="left">
      <button onclick={onback}>← slides</button>
      <HoverBar>{@render fileControls?.()}</HoverBar>
    </span>
    <h1>{title}</h1>
    <span class="right">
      <ViewControls cube={showScene} spaces={showSpaces} tabs={showTabs} oncube={toggleScene} onspaces={(v) => (showSpaces = v)} ontabs={(v) => (showTabs = v)} highlight={showHighlight} onhighlight={(v) => (showHighlight = v)} lang={previewLang} onlang={(v) => (previewLang = v)} />
    </span>
  </header>
  <main>
    <Panels bind:split={splitL} bind:lsplit={splitS} data={lastGood.data} error={result.error} durationMs={TRANSITION_MS} previewLabel={previewLang.toUpperCase()}>
      {#snippet dtab()}
        <CodeEditor bind:value={text} {showSpaces} {showTabs} highlight={showHighlight} zoom={DTAB_ZOOM} />
      {/snippet}
      {#snippet json()}
        <AnimatedCode code={previewCode} lang={previewLang} mode="move" zoom={JSON_ZOOM} durationMs={TRANSITION_MS} dim={!!result.error} plain={!showHighlight} />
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
  button {
    justify-self: start;
    color: var(--muted);
    background: none;
    border: 0;
    font: inherit;
    font-size: var(--small-font-size);
    cursor: pointer;
  }
  .right {
    justify-self: end;
  }
  .left {
    display: flex;
    align-items: center;
    gap: var(--space-m);
    justify-self: start;
  }
  button:hover {
    color: var(--fg);
  }
  main {
    position: relative;
    min-height: 0;
  }
</style>
